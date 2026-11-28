import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../contexts/ThemeContext';
import { medicationService } from '../../../services/api';

const FORMAS_ADMINISTRACAO = ['Oral', 'Injetável', 'Tópico', 'Gotas', 'Outro'];

const getTodayBr = () => {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

const maskDateBr = (value) => {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
};

const parseBrDateToIso = (value) => {
  if (!value) return '';
  const clean = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  const parts = clean.split('/');
  if (parts.length === 3 && parts[2].length === 4) {
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }
  return clean;
};

export default function AddMedicationModal({
  visible,
  onClose,
  idosoCpf,
  onMedicationCreated,
}) {
  const { colors } = useTheme();
  const [nomeMedicamento, setNomeMedicamento] = useState('');
  const [dosagem, setDosagem] = useState('');
  const [formaAdministracao, setFormaAdministracao] = useState('Oral');
  const [dataInicio, setDataInicio] = useState(() => getTodayBr());
  const [horarios, setHorarios] = useState('08:00');
  const [instrucoes, setInstrucoes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!nomeMedicamento.trim()) {
      setError('Informe o nome do medicamento.');
      return;
    }
    if (!idosoCpf) {
      setError('Idoso não selecionado.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      // O backend espera List<LocalTime> no formato ["HH:mm"] ou ["HH:mm:ss"]
      const parsedHorarios = horarios
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => {
          // Garante formato HH:mm:ss ou HH:mm para LocalTime
          const parts = t.split(':');
          const hh = parts[0]?.padStart(2, '0') || '08';
          const mm = parts[1]?.padStart(2, '0') || '00';
          return `${hh}:${mm}:00`;
        });

      const isoDate = parseBrDateToIso(dataInicio) || new Date().toISOString().split('T')[0];

      await medicationService.create(idosoCpf, {
        nomeMedicamento: nomeMedicamento.trim(),
        dosagem: dosagem.trim() || 'Conforme prescrição',
        formaAdministracao: formaAdministracao || 'Oral',
        dataInicio: isoDate,
        nomeUsuario: 'Idoso',
        horarios: parsedHorarios.length > 0 ? parsedHorarios : ['08:00:00'],
        instrucoes: instrucoes.trim(),
        repetirDiariamente: true,
        intervaloHoras: 24,
        intervaloMinutos: 0,
      });

      setNomeMedicamento('');
      setDosagem('');
      setFormaAdministracao('Oral');
      setDataInicio(getTodayBr());
      setHorarios('08:00');
      setInstrucoes('');
      onClose();
      if (onMedicationCreated) onMedicationCreated();
    } catch (err) {
      const msg = err.friendlyMessage || err.message || '';
      if (msg.includes('data_inicio') || msg.includes('Column') || msg.includes('could not execute statement')) {
        setError('Erro ao salvar no banco de dados. Verifique os dados do medicamento.');
      } else {
        setError(msg || 'Erro ao cadastrar medicamento.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardContainer}
      >
        <View style={styles.backdrop}>
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.cardBackground,
                borderColor: colors.cardBorder,
              },
            ]}
          >
            {/* Header */}
            <View style={styles.header}>
              <Text style={[styles.title, { color: colors.text }]}>Novo Medicamento</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Feather name="x" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
            {error ? (
              <View style={styles.errorBanner}>
                <Feather name="alert-circle" size={15} color="#ef4444" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Nome */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.label }]}>Nome do Remédio *</Text>
              <TextInput
                style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                placeholder="Ex: Losartana, Metformina, Dipirona"
                placeholderTextColor={colors.inputPlaceholder}
                value={nomeMedicamento}
                onChangeText={setNomeMedicamento}
              />
            </View>

            {/* Dosagem */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.label }]}>Dosagem</Text>
              <TextInput
                style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                placeholder="Ex: 50mg, 1 comprimido, 20 gotas"
                placeholderTextColor={colors.inputPlaceholder}
                value={dosagem}
                onChangeText={setDosagem}
              />
            </View>

            {/* Forma de Administração */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.label }]}>Forma de Administração</Text>
              <View style={styles.chipsRow}>
                {FORMAS_ADMINISTRACAO.map((forma) => {
                  const isSelected = formaAdministracao === forma;
                  return (
                    <TouchableOpacity
                      key={forma}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: isSelected ? colors.roleActiveBg : colors.roleInactiveBg,
                          borderColor: isSelected ? colors.primary : colors.cardBorder,
                        },
                      ]}
                      onPress={() => setFormaAdministracao(forma)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: isSelected ? colors.primary : colors.subtitle,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {forma}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Data de Início */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.label }]}>Data de Início (DD/MM/AAAA)</Text>
              <TextInput
                style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                placeholder="Ex: 19/11/2026"
                placeholderTextColor={colors.inputPlaceholder}
                keyboardType="numeric"
                maxLength={10}
                value={dataInicio}
                onChangeText={(val) => setDataInicio(maskDateBr(val))}
              />
            </View>

            {/* Horários */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.label }]}>Horários (separados por vírgula)</Text>
              <TextInput
                style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                placeholder="Ex: 08:00, 14:00, 20:00"
                placeholderTextColor={colors.inputPlaceholder}
                value={horarios}
                onChangeText={setHorarios}
              />
            </View>

            {/* Instruções */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.label }]}>Instruções de administração</Text>
              <TextInput
                style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                placeholder="Ex: Tomar em jejum, com água, após almoço"
                placeholderTextColor={colors.inputPlaceholder}
                value={instrucoes}
                onChangeText={setInstrucoes}
              />
            </View>

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: colors.primary }]}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitBtnText}>Salvar Prescrição</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.15)',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  content: {
    paddingVertical: 16,
    gap: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: 10,
    borderRadius: 8,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
  },
  submitBtn: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});

