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
import { eventService } from '../../../services/api';

const categories = ['Consulta', 'Atividade', 'Medicação', 'Social'];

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

const maskTime = (value) => {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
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

export default function AddEventModal({
  visible,
  onClose,
  idosoCpf,
  onEventCreated,
}) {
  const { colors } = useTheme();
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState('Consulta');
  const [data, setData] = useState(() => getTodayBr());
  const [horaInicio, setHoraInicio] = useState('09:00');
  const [horaFim, setHoraFim] = useState('10:00');
  const [localEvento, setLocalEvento] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!titulo.trim()) {
      setError('Por favor, informe o título do evento.');
      return;
    }
    if (!idosoCpf) {
      setError('Idoso não selecionado.');
      return;
    }

    const isoDate = parseBrDateToIso(data);
    if (!isoDate || isoDate.length < 10) {
      setError('Por favor, informe uma data válida no formato DD/MM/AAAA.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const safeDesc = observacoes.trim() || titulo.trim() || 'Evento';

      await eventService.create(idosoCpf, {
        titulo: titulo.trim(),
        descricao: safeDesc,
        categoria: categoria || 'Consulta',
        data: isoDate,
        horaInicio: horaInicio || '09:00',
        horaFim: horaFim || '10:00',
        localEvento: localEvento.trim(),
        observacoes: observacoes.trim(),
        status: 'PENDENTE',
      });

      setTitulo('');
      setData(getTodayBr());
      setHoraInicio('09:00');
      setHoraFim('10:00');
      setLocalEvento('');
      setObservacoes('');
      onClose();
      if (onEventCreated) onEventCreated();
    } catch (err) {
      const msg = err.friendlyMessage || err.message || '';
      if (msg.includes('descricao') || msg.includes('Column') || msg.includes('could not execute statement')) {
        setError('Erro ao salvar no banco de dados. Verifique os dados do evento.');
      } else {
        setError(msg || 'Erro ao salvar o evento.');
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
              <Text style={[styles.title, { color: colors.text }]}>Adicionar Evento</Text>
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

            {/* Título */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.label }]}>Título do Evento *</Text>
              <TextInput
                style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                placeholder="Ex: Consulta com Cardiologista, Fisioterapia"
                placeholderTextColor={colors.inputPlaceholder}
                value={titulo}
                onChangeText={setTitulo}
              />
            </View>

            {/* Categoria */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.label }]}>Categoria</Text>
              <View style={styles.categoriesRow}>
                {categories.map((cat) => {
                  const isSelected = categoria === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.catBadge,
                        {
                          backgroundColor: isSelected ? colors.roleActiveBg : colors.roleInactiveBg,
                          borderColor: isSelected ? colors.primary : colors.cardBorder,
                        },
                      ]}
                      onPress={() => setCategoria(cat)}
                    >
                      <Text
                        style={[
                          styles.catText,
                          {
                            color: isSelected ? colors.primary : colors.subtitle,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Data e Horários */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1.2 }]}>
                <Text style={[styles.label, { color: colors.label }]}>Data (DD/MM/AAAA) *</Text>
                <TextInput
                  style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                  placeholder="Ex: 22/10/2026"
                  placeholderTextColor={colors.inputPlaceholder}
                  keyboardType="numeric"
                  maxLength={10}
                  value={data}
                  onChangeText={(val) => setData(maskDateBr(val))}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 0.9 }]}>
                <Text style={[styles.label, { color: colors.label }]}>Início</Text>
                <TextInput
                  style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                  placeholder="09:00"
                  placeholderTextColor={colors.inputPlaceholder}
                  keyboardType="numeric"
                  maxLength={5}
                  value={horaInicio}
                  onChangeText={(val) => setHoraInicio(maskTime(val))}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 0.9 }]}>
                <Text style={[styles.label, { color: colors.label }]}>Fim</Text>
                <TextInput
                  style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                  placeholder="10:00"
                  placeholderTextColor={colors.inputPlaceholder}
                  keyboardType="numeric"
                  maxLength={5}
                  value={horaFim}
                  onChangeText={(val) => setHoraFim(maskTime(val))}
                />
              </View>
            </View>

            {/* Local */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.label }]}>Local / Endereço</Text>
              <TextInput
                style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                placeholder="Ex: Clínica São Lucas, Sala 302, Em casa"
                placeholderTextColor={colors.inputPlaceholder}
                value={localEvento}
                onChangeText={setLocalEvento}
              />
            </View>

            {/* Observações */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.label }]}>Observações</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.inputText, borderColor: colors.inputBorder },
                ]}
                placeholder="Ex: Levar exames anteriores e carteira do convênio"
                placeholderTextColor={colors.inputPlaceholder}
                value={observacoes}
                onChangeText={setObservacoes}
                multiline
                numberOfLines={3}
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
                <Text style={styles.submitBtnText}>Salvar Evento</Text>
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
    maxHeight: '90%',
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
  textArea: {
    height: 72,
    textAlignVertical: 'top',
    paddingTop: 10,
  },
  categoriesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  catText: {
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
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

