import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../contexts/ThemeContext';

export default function QuickActionGrid({ onActionPress }) {
  const { colors, darkMode } = useTheme();

  const actions = [
    {
      id: 'emergencia',
      title: 'Emergência',
      subtitle: 'SAMU 192 e contatos',
      icon: 'alert-triangle',
      color: '#ef4444',
      isEmergency: true,
    },
    {
      id: 'medicamentos',
      title: 'Medicamentos',
      subtitle: 'Prescrições e horários',
      icon: 'activity',
      color: colors.primary,
    },
    {
      id: 'agenda',
      title: 'Agenda',
      subtitle: 'Consultas e atividades',
      icon: 'calendar',
      color: '#3b82f6',
    },
    {
      id: 'novo-evento',
      title: 'Novo Evento',
      subtitle: 'Registrar compromisso',
      icon: 'plus-circle',
      color: '#10b981',
    },
    {
      id: 'vincular-idoso',
      title: 'Vincular Idoso',
      subtitle: 'Enviar convite por CPF',
      icon: 'user-plus',
      color: '#8b5cf6',
    },
    {
      id: 'atualizar-idoso',
      title: 'Dados do Idoso',
      subtitle: 'Saúde, IMC e alergias',
      icon: 'user-check',
      color: '#06b6d4',
    },
    {
      id: 'configuracoes',
      title: 'Configurações',
      subtitle: 'Perfil e preferências',
      icon: 'settings',
      color: colors.subtitle,
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Acesso Rápido</Text>
      <View style={styles.grid}>
        {actions.map((item) => {
          const isEmerg = Boolean(item.isEmergency);
          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.tile,
                isEmerg && styles.tileEmergency,
                {
                  backgroundColor: isEmerg
                    ? darkMode
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fee2e2'
                    : colors.cardBackground,
                  borderColor: isEmerg
                    ? darkMode
                      ? 'rgba(239, 68, 68, 0.35)'
                      : '#fca5a5'
                    : colors.cardBorder,
                  shadowColor: colors.cardShadow,
                },
              ]}
              onPress={() => onActionPress && onActionPress(item.id)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: isEmerg
                      ? '#ef4444'
                      : darkMode
                      ? `${item.color}25`
                      : `${item.color}15`,
                  },
                ]}
              >
                <Feather
                  name={item.icon}
                  size={18}
                  color={isEmerg ? '#ffffff' : item.color}
                />
              </View>

              <View style={styles.tileText}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[
                    styles.tileTitle,
                    { color: isEmerg ? '#ef4444' : colors.text },
                  ]}
                >
                  {item.title}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tileSubtitle,
                    { color: isEmerg ? '#b91c1c' : colors.subtitle },
                  ]}
                >
                  {item.subtitle}
                </Text>
              </View>

              {isEmerg ? (
                <Feather
                  name="chevron-right"
                  size={16}
                  color="#ef4444"
                />
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    gap: 8,
  },
  tileEmergency: {
    width: '100%',
    paddingHorizontal: 14,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: {
    flex: 1,
  },
  tileTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  tileSubtitle: {
    fontSize: 10,
  },
});

