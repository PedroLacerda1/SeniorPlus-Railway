import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../contexts/ThemeContext';

const formatCpf = (valor) => {
  if (!valor) return '--';
  const digits = String(valor).replace(/\D/g, '');
  if (digits.length !== 11) return valor;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
};

const maskCpf = (valor) => {
  const digits = String(valor || '').replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.***-**`;
  }
  return '***.***.***-**';
};

const formatPhone = (valor) => {
  if (!valor) return '';
  const digits = String(valor).replace(/\D/g, '');
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return valor;
};

function getInitials(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'ID';
  return words.length === 1
    ? words[0].slice(0, 2).toUpperCase()
    : `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function parseImc(rawImc, peso, altura) {
  let value = null;
  let classification = '';

  if (rawImc) {
    const str = String(rawImc).trim();
    // Casos: "IMC: 20.45 - Abaixo do peso", "20.45 - Abaixo do peso", "20.5"
    const match = str.match(/(?:IMC:\s*)?([0-9]+(?:[.,][0-9]+)?)(?:\s*-\s*(.+))?/i);
    if (match && match[1]) {
      value = match[1].replace(',', '.');
      classification = (match[2] || '').trim();
    } else {
      const numOnly = parseFloat(str.replace(',', '.'));
      if (!Number.isNaN(numOnly)) {
        value = String(numOnly);
      } else {
        classification = str;
      }
    }
  }

  if (!value && peso && altura) {
    const h = altura > 3 ? altura / 100 : altura;
    if (h > 0) {
      const calc = peso / (h * h);
      value = calc.toFixed(1);
    }
  }

  if (value && !classification) {
    const num = parseFloat(value);
    if (num < 18.5) classification = 'Abaixo do peso';
    else if (num < 25) classification = 'Peso normal';
    else if (num < 30) classification = 'Sobrepeso';
    else classification = 'Obesidade';
  }

  return {
    value: value ? Number(value).toFixed(1) : null,
    classification,
  };
}

function getImcStyle(classification, darkMode) {
  const lower = (classification || '').toLowerCase();
  if (lower.includes('normal') || lower.includes('ideal')) {
    return {
      bg: darkMode ? 'rgba(34, 197, 94, 0.2)' : '#dcfce7',
      border: darkMode ? 'rgba(34, 197, 94, 0.4)' : '#86efac',
      text: darkMode ? '#4ade80' : '#15803d',
    };
  }
  if (lower.includes('abaixo') || lower.includes('magreza')) {
    return {
      bg: darkMode ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7',
      border: darkMode ? 'rgba(245, 158, 11, 0.4)' : '#fcd34d',
      text: darkMode ? '#fbbf24' : '#b45309',
    };
  }
  if (lower.includes('sobrepeso') || lower.includes('obeso') || lower.includes('obesidade')) {
    return {
      bg: darkMode ? 'rgba(239, 68, 68, 0.2)' : '#fee2e2',
      border: darkMode ? 'rgba(239, 68, 68, 0.4)' : '#fca5a5',
      text: darkMode ? '#f87171' : '#b91c1c',
    };
  }
  return {
    bg: darkMode ? 'rgba(100, 116, 139, 0.2)' : '#f1f5f9',
    border: darkMode ? 'rgba(100, 116, 139, 0.4)' : '#cbd5e1',
    text: darkMode ? '#94a3b8' : '#475569',
  };
}

function calculateAge(birthDate) {
  if (!birthDate) return null;
  const date = new Date(birthDate);
  if (Number.isNaN(date.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  if (
    today.getMonth() < date.getMonth() ||
    (today.getMonth() === date.getMonth() && today.getDate() < date.getDate())
  ) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export default function ElderlyProfileCard({ elderly, onEditPress, onInvitePress }) {
  const { colors, darkMode } = useTheme();
  const [cpfVisible, setCpfVisible] = useState(false);

  if (!elderly) {
    return (
      <View
        style={[
          styles.emptyCard,
          {
            backgroundColor: colors.cardBackground,
            borderColor: colors.cardBorder,
          },
        ]}
      >
        <Feather name="user-plus" size={36} color={colors.primary} />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>Nenhum idoso vinculado</Text>
        <Text style={[styles.emptySubtitle, { color: colors.subtitle }]}>
          Solicite o vínculo com o idoso informando o CPF dele para acompanhar medicamentos, agenda e saúde em tempo real.
        </Text>
        {onInvitePress ? (
          <TouchableOpacity
            style={[styles.inviteButton, { backgroundColor: colors.primary }]}
            onPress={onInvitePress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Vincular Idoso Agora"
          >
            <Feather name="user-check" size={16} color="#ffffff" />
            <Text style={styles.inviteButtonText}>Vincular Idoso Agora</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }

  const name = elderly.nome || 'Nome não informado';
  const age = elderly.idade ?? calculateAge(elderly.dataNascimento);
  const formattedCpf = cpfVisible
    ? formatCpf(elderly.cpf)
    : maskCpf(elderly.cpf);
  const phone = formatPhone(elderly.telefone);
  const imcInfo = parseImc(elderly.imc, elderly.peso, elderly.altura);
  const imcStyle = getImcStyle(imcInfo.classification, darkMode);

  const allergiesRaw = Array.isArray(elderly.alergias)
    ? elderly.alergias
    : String(elderly.alergias || '')
        .split(',')
        .map((item) => item.trim());
  const allergyList = allergiesRaw.filter((item) => Boolean(item && item !== '-'));

  const handleCall = () => {
    if (elderly.telefone) {
      const cleanPhone = String(elderly.telefone).replace(/\D/g, '');
      Linking.openURL(`tel:${cleanPhone}`);
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.cardBackground,
          borderColor: colors.cardBorder,
          shadowColor: colors.cardShadow,
        },
      ]}
    >
      {/* Top row: Avatar + Name + Edit button */}
      <View style={styles.headerRow}>
        <View style={[styles.avatar, { backgroundColor: colors.roleActiveBg, borderColor: colors.primary }]}>
          <Text style={[styles.avatarText, { color: colors.primary }]}>{getInitials(name)}</Text>
        </View>

        <View style={styles.headerInfo}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>{name}</Text>
          <View style={styles.cpfRow}>
            <Text style={[styles.cpfText, { color: colors.subtitle }]}>CPF: {formattedCpf}</Text>
            <TouchableOpacity
              onPress={() => setCpfVisible(!cpfVisible)}
              style={styles.cpfToggle}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name={cpfVisible ? 'eye-off' : 'eye'}
                size={14}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>
        </View>

        {onEditPress ? (
          <TouchableOpacity
            style={[styles.editButton, { backgroundColor: colors.roleInactiveBg, borderColor: colors.cardBorder }]}
            onPress={onEditPress}
            activeOpacity={0.7}
          >
            <Feather name="edit-2" size={15} color={colors.primary} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={[styles.divider, { backgroundColor: colors.dividerLine }]} />

      {/* Details: Idade, Tipo Sanguíneo, Telefone e IMC */}
      <View style={styles.detailsContainer}>
        {/* Row 1: Idade & Tipo Sanguíneo */}
        <View style={styles.detailRow}>
          <View style={styles.detailItemHalf}>
            <Feather name="calendar" size={14} color={colors.primary} />
            <Text style={[styles.detailLabel, { color: colors.subtitle }]}>Idade:</Text>
            <Text numberOfLines={1} style={[styles.detailValue, { color: colors.text }]}>
              {age != null ? `${age} anos` : 'Não informada'}
            </Text>
          </View>

          <View style={styles.detailItemHalf}>
            <Feather name="droplet" size={14} color="#ef4444" />
            <Text style={[styles.detailLabel, { color: colors.subtitle }]}>Sangue:</Text>
            <Text numberOfLines={1} style={[styles.detailValue, { color: colors.text }]}>
              {elderly.tipoSanguineo || 'Não inf.'}
            </Text>
          </View>
        </View>

        {/* Row 2: Telefone (Largura completa, sem estourar o card) */}
        <View style={styles.detailItemFull}>
          <Feather name="phone" size={14} color={colors.primary} />
          <Text style={[styles.detailLabel, { color: colors.subtitle }]}>Telefone:</Text>
          <TouchableOpacity
            onPress={handleCall}
            disabled={!elderly.telefone}
            style={styles.phoneTouchable}
            activeOpacity={0.7}
          >
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[
                styles.detailValue,
                { color: phone ? colors.primary : colors.text },
              ]}
            >
              {phone || 'Não informado'}
            </Text>
            {phone ? (
              <Feather name="external-link" size={11} color={colors.primary} style={styles.phoneIcon} />
            ) : null}
          </TouchableOpacity>
        </View>

        {/* Row 3: IMC com valor numérico e badge de classificação */}
        <View style={styles.detailItemFull}>
          <Feather name="activity" size={14} color="#3b82f6" />
          <Text style={[styles.detailLabel, { color: colors.subtitle }]}>IMC:</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>
            {imcInfo.value ? imcInfo.value : 'Não calc.'}
          </Text>
          {imcInfo.classification ? (
            <View
              style={[
                styles.imcChip,
                {
                  backgroundColor: imcStyle.bg,
                  borderColor: imcStyle.border,
                },
              ]}
            >
              <Text numberOfLines={1} style={[styles.imcChipText, { color: imcStyle.text }]}>
                {imcInfo.classification}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Allergies section */}
      <View style={styles.allergiesContainer}>
        <Text style={[styles.allergyLabel, { color: colors.subtitle }]}>Alergias:</Text>
        <View style={styles.allergyList}>
          {allergyList.length > 0 ? (
            allergyList.map((allergy, index) => (
              <View
                key={index}
                style={[
                  styles.allergyBadge,
                  {
                    backgroundColor: darkMode ? 'rgba(239, 68, 68, 0.2)' : '#fee2e2',
                    borderColor: darkMode ? 'rgba(239, 68, 68, 0.4)' : '#fca5a5',
                  },
                ]}
              >
                <Feather name="alert-circle" size={11} color="#ef4444" />
                <Text style={styles.allergyText}>{allergy}</Text>
              </View>
            ))
          ) : (
            <Text style={[styles.noAllergyText, { color: colors.subtitle }]}>Nenhuma alergia relatada</Text>
          )}
        </View>
      </View>

      {/* Observation */}
      {elderly.observacao ? (
        <View
          style={[
            styles.obsBox,
            {
              backgroundColor: colors.roleInactiveBg,
              borderColor: colors.cardBorder,
            },
          ]}
        >
          <Feather name="info" size={13} color={colors.primary} />
          <Text style={[styles.obsText, { color: colors.subtitle }]}>
            {elderly.observacao}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    elevation: 3,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    width: '100%',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  inviteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 8,
  },
  inviteButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
  },
  headerInfo: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  cpfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cpfText: {
    fontSize: 13,
  },
  cpfToggle: {
    padding: 2,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  detailsContainer: {
    gap: 8,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailItemHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailItemFull: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  phoneTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 4,
  },
  phoneIcon: {
    marginLeft: 2,
  },
  imcChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    marginLeft: 6,
    maxWidth: '55%',
  },
  imcChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailLabel: {
    fontSize: 12,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  allergiesContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 4,
  },
  allergyLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  allergyList: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  allergyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  allergyText: {
    fontSize: 11,
    color: '#ef4444',
    fontWeight: '600',
  },
  noAllergyText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  obsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 10,
  },
  obsText: {
    fontSize: 11,
    flex: 1,
  },
});

