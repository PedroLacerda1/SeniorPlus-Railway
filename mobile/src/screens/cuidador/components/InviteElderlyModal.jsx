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
  Alert,
} from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../../../contexts/ThemeContext';
import { elderlyService } from '../../../services/api';

export default function InviteElderlyModal({
  visible,
  onClose,
  onInviteSent,
}) {
  const { colors } = useTheme();
  const [cpf, setCpf] = useState('');
  const [mensagem, setMensagem] = useState('Gostaria de ser seu cuidador no Senior+');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCpfChange = (text) => {
    const raw = text.replace(/\D/g, '').slice(0, 11);
    let formatted = raw;
    if (raw.length > 9) {
      formatted = `${raw.slice(0, 3)}.${raw.slice(3, 6)}.${raw.slice(6, 9)}-${raw.slice(9)}`;
    } else if (raw.length > 6) {
      formatted = `${raw.slice(0, 3)}.${raw.slice(3, 6)}.${raw.slice(6)}`;
    } else if (raw.length > 3) {
      formatted = `${raw.slice(0, 3)}.${raw.slice(3)}`;
    }
    setCpf(formatted);
  };

  const handleSubmit = async () => {
    const rawCpf = cpf.replace(/\D/g, '');
    if (!rawCpf || rawCpf.length !== 11) {
      setError('Por favor, informe um CPF válido com 11 dígitos.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await elderlyService.requestLink(rawCpf, mensagem.trim());
      Alert.alert(
        'Solicitação Enviada!',
        'O convite de vínculo foi enviado ao idoso. Assim que ele aceitar no aplicativo dele, você terá acesso completo aos cuidados.',
      );
      setCpf('');
      setMensagem('Gostaria de ser seu cuidador no Senior+');
      onClose();
      if (onInviteSent) onInviteSent();
    } catch (err) {
      setError(err.friendlyMessage || 'Não foi possível enviar a solicitação. Verifique se o CPF do idoso está cadastrado.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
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
              <View style={styles.headerTitleRow}>
                <View style={[styles.headerIconCircle, { backgroundColor: `${colors.primary}22` }]}>
                  <FontAwesome5 name="user-plus" size={18} color={colors.primary} />
                </View>
                <View>
                  <Text style={[styles.title, { color: colors.text }]}>
                    Vincular Idoso
                  </Text>
                  <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                    Envie um convite de acompanhamento
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={onClose}
                style={[styles.closeBtn, { backgroundColor: colors.background }]}
                accessibilityRole="button"
                accessibilityLabel="Fechar janela"
              >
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
                  <Feather name="alert-circle" size={16} color="#ef4444" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* Explicação amigável */}
              <View style={[styles.infoBox, { backgroundColor: colors.background, borderColor: colors.cardBorder }]}>
                <Feather name="info" size={16} color={colors.primary} />
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                  Para cuidar de um idoso, peça a ele o número do seu CPF cadastrado. Ao enviar o convite, ele receberá uma notificação na tela dele para aceitar o vínculo.
                </Text>
              </View>

              {/* CPF do Idoso */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.label }]}>CPF do Idoso *</Text>
                <TextInput
                  style={[styles.input, { color: colors.inputText, borderColor: colors.inputBorder }]}
                  placeholder="000.000.000-00"
                  placeholderTextColor={colors.placeholder || colors.inputPlaceholder}
                  keyboardType="numeric"
                  value={cpf}
                  onChangeText={handleCpfChange}
                  maxLength={14}
                />
              </View>

              {/* Mensagem personalizada */}
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.label }]}>Mensagem de Apresentação</Text>
                <TextInput
                  style={[styles.input, styles.textArea, { color: colors.inputText, borderColor: colors.inputBorder }]}
                  placeholder="Ex: Olá, sou seu cuidador e vou acompanhar seus medicamentos."
                  placeholderTextColor={colors.placeholder || colors.inputPlaceholder}
                  value={mensagem}
                  onChangeText={setMensagem}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              {/* Botão de Envio */}
              <TouchableOpacity
                style={[styles.submitBtn, { backgroundColor: colors.primary }]}
                onPress={handleSubmit}
                disabled={isSubmitting}
                accessibilityRole="button"
                accessibilityLabel="Enviar solicitação de vínculo"
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <>
                    <Feather name="send" size={18} color="#ffffff" />
                    <Text style={styles.submitBtnText}>Enviar Convite de Vínculo</Text>
                  </>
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
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '90%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#37415133',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 20,
    gap: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    flex: 1,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  textArea: {
    minHeight: 80,
    paddingTop: 10,
  },
  submitBtn: {
    minHeight: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
});
