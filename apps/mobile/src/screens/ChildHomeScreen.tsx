import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  CHILD_TOUCH_TARGET_DP,
  FAMILIA_SILVA_PERSONAS,
  FONT_FAMILIES,
  RADII,
  SPACING,
  resolveColorPalette,
} from '@parenting-tools/design-tokens';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ChildHome'>;

export function ChildHomeScreen({ route, navigation }: Props) {
  const { childId, childName } = route.params;
  const persona = FAMILIA_SILVA_PERSONAS.find((p) => p.id === childId);
  const prefs = persona?.accessibilityPrefs;

  const palette = resolveColorPalette(prefs?.theme ?? 'light', prefs?.highContrast ?? false);
  const useDyslexia = prefs?.dyslexiaFont ?? false;
  const displayFont = useDyslexia
    ? FONT_FAMILIES.mobile.dyslexiaBold
    : FONT_FAMILIES.mobile.displayExtraBold;
  const bodyFont = useDyslexia ? FONT_FAMILIES.mobile.dyslexia : FONT_FAMILIES.mobile.standard;
  const boldFont = useDyslexia
    ? FONT_FAMILIES.mobile.dyslexiaBold
    : FONT_FAMILIES.mobile.standardBold;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={[styles.title, { color: palette.textPrimary, fontFamily: displayFont }]}>
        Bom dia, {childName}!
      </Text>
      <Text style={[styles.subtitle, { color: palette.textSecondary, fontFamily: bodyFont }]}>
        Área da Criança (Verde-broto) · Linha do tempo Meu Dia: Manhã, Tarde e Noite.
      </Text>

      <View style={styles.periodRow}>
        <View style={[styles.periodChip, { backgroundColor: palette.periodMorning }]}>
          <Text style={[styles.periodText, { color: palette.textPrimary, fontFamily: boldFont }]}>
            Manhã
          </Text>
        </View>
        <View style={[styles.periodChip, { backgroundColor: palette.periodAfternoon }]}>
          <Text style={[styles.periodText, { color: palette.textPrimary, fontFamily: boldFont }]}>
            Tarde
          </Text>
        </View>
        <View style={[styles.periodChip, { backgroundColor: palette.periodNight }]}>
          <Text
            style={[styles.periodText, { color: palette.periodNightText, fontFamily: boldFont }]}
          >
            Noite
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
            borderWidth: prefs?.highContrast ? 2 : 1,
          },
        ]}
      >
        <Text
          style={[
            styles.cardTitle,
            { color: palette.textPrimary, fontFamily: FONT_FAMILIES.mobile.display },
          ]}
        >
          Perfil de Acessibilidade Ativo
        </Text>
        <Text style={[styles.cardText, { color: palette.textSecondary, fontFamily: bodyFont }]}>
          Modo: {prefs?.simpleMode ? 'Simples (uma coisa por vez)' : 'Padrão'} · Escala:{' '}
          {Math.round((prefs?.fontScale ?? 1) * 100)}% · Fonte:{' '}
          {useDyslexia ? 'Lexend (Dislexia)' : 'Atkinson Hyperlegible Next'}
        </Text>
      </View>

      <View
        style={[
          styles.helpPreview,
          { backgroundColor: palette.helpSoft, borderColor: palette.help },
        ]}
      >
        <Text style={[styles.helpText, { color: palette.help, fontFamily: boldFont }]}>
          Preciso de ajuda (Lilás-ajuda · acolher sem alarmar)
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Trocar de perfil"
        onPress={() => navigation.goBack()}
        style={[styles.backButton, { backgroundColor: palette.accent }]}
      >
        <Text style={[styles.backButtonText, { color: palette.onAccent, fontFamily: boldFont }]}>
          Trocar de Perfil (PIN na Sprint 3)
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.xl,
    gap: SPACING.lg,
  },
  title: {
    fontSize: 28,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
  },
  periodRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  periodChip: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  periodText: {
    fontSize: 14,
  },
  card: {
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    gap: SPACING.xs,
  },
  cardTitle: {
    fontSize: 18,
  },
  cardText: {
    fontSize: 14,
    lineHeight: 20,
  },
  helpPreview: {
    minHeight: 48,
    borderRadius: RADII.pill,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  helpText: {
    fontSize: 15,
  },
  backButton: {
    minHeight: CHILD_TOUCH_TARGET_DP,
    borderRadius: RADII.pill,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  backButtonText: {
    fontSize: 16,
  },
});
