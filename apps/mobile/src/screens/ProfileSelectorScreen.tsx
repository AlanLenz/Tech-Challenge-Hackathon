import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  CHILD_TOUCH_TARGET_DP,
  FAMILIA_SILVA_PERSONAS,
  FONT_FAMILIES,
  MIN_TOUCH_TARGET_DP,
  PRODUCT_IDENTITY,
  RADII,
  SPACING,
  resolveColorPalette,
} from '@parenting-tools/design-tokens';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileSelector'>;

export function ProfileSelectorScreen({ navigation }: Props) {
  const [dyslexiaFont, setDyslexiaFont] = useState(false);
  const [highContrast, setHighContrast] = useState(false);

  const palette = resolveColorPalette('light', highContrast);
  const displayFont = dyslexiaFont
    ? FONT_FAMILIES.mobile.dyslexiaBold
    : FONT_FAMILIES.mobile.displayExtraBold;
  const bodyFont = dyslexiaFont ? FONT_FAMILIES.mobile.dyslexia : FONT_FAMILIES.mobile.standard;
  const boldFont = dyslexiaFont
    ? FONT_FAMILIES.mobile.dyslexiaBold
    : FONT_FAMILIES.mobile.standardBold;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={styles.header}>
        <Text style={[styles.orgLabel, { color: palette.textSecondary, fontFamily: bodyFont }]}>
          {PRODUCT_IDENTITY.organization}
        </Text>
        <Text style={[styles.title, { color: palette.textPrimary, fontFamily: displayFont }]}>
          autonom<Text style={{ color: palette.accent }}>inhos</Text>
        </Text>
        <Text style={[styles.tagline, { color: palette.textPrimary, fontFamily: boldFont }]}>
          {PRODUCT_IDENTITY.tagline}
        </Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary, fontFamily: bodyFont }]}>
          Escolha seu perfil para acessar a rotina da família.
        </Text>
      </View>

      <View style={styles.togglesRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Alternar fonte para dislexia"
          accessibilityState={{ selected: dyslexiaFont }}
          onPress={() => setDyslexiaFont((prev) => !prev)}
          style={[
            styles.toggleButton,
            {
              backgroundColor: dyslexiaFont ? palette.primary : palette.surface,
              borderColor: palette.border,
            },
          ]}
        >
          <Text
            style={[
              styles.toggleText,
              {
                color: dyslexiaFont ? palette.onPrimary : palette.textPrimary,
                fontFamily: boldFont,
              },
            ]}
          >
            Fonte: {dyslexiaFont ? 'Lexend (Dislexia)' : 'Atkinson Padrão'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Alternar alto contraste"
          accessibilityState={{ selected: highContrast }}
          onPress={() => setHighContrast((prev) => !prev)}
          style={[
            styles.toggleButton,
            {
              backgroundColor: highContrast ? palette.accent : palette.surface,
              borderColor: palette.border,
            },
          ]}
        >
          <Text
            style={[
              styles.toggleText,
              {
                color: highContrast ? palette.onAccent : palette.textPrimary,
                fontFamily: boldFont,
              },
            ]}
          >
            Alto Contraste: {highContrast ? 'Ativo' : 'Padrão'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.list}>
        {FAMILIA_SILVA_PERSONAS.map((persona) => {
          const isChild = persona.role === 'CHILD';
          return (
            <Pressable
              key={persona.id}
              accessibilityRole="button"
              accessibilityLabel={`Entrar como ${persona.name}, perfil ${
                isChild ? 'Criança' : 'Responsável'
              }`}
              onPress={() => {
                if (isChild) {
                  navigation.navigate('ChildHome', {
                    childId: persona.id,
                    childName: persona.name,
                    role: 'CHILD',
                  });
                } else {
                  navigation.navigate('GuardianQuick', {
                    guardianId: persona.id,
                    guardianName: persona.name,
                    role: 'GUARDIAN',
                  });
                }
              }}
              style={[
                styles.profileCard,
                {
                  minHeight: isChild
                    ? CHILD_TOUCH_TARGET_DP + SPACING.xl
                    : MIN_TOUCH_TARGET_DP + SPACING.xl,
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  borderWidth: highContrast ? 2 : 1,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <Text
                  style={[
                    styles.cardTitle,
                    { color: palette.textPrimary, fontFamily: FONT_FAMILIES.mobile.display },
                  ]}
                >
                  {persona.name}
                </Text>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: isChild ? palette.accentSoft : palette.primarySoft },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      {
                        color: isChild ? palette.accent : palette.primary,
                        fontFamily: boldFont,
                      },
                    ]}
                  >
                    {isChild ? `${persona.age} anos` : 'Responsável'}
                  </Text>
                </View>
              </View>
              <Text
                style={[styles.cardSummary, { color: palette.textSecondary, fontFamily: bodyFont }]}
              >
                {persona.summary}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.xl,
    gap: SPACING.lg,
  },
  header: {
    gap: SPACING.xs,
  },
  orgLabel: {
    fontSize: 13,
  },
  title: {
    fontSize: 32,
  },
  tagline: {
    fontSize: 18,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
  },
  togglesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  toggleButton: {
    minHeight: MIN_TOUCH_TARGET_DP,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  toggleText: {
    fontSize: 14,
  },
  list: {
    gap: SPACING.md,
  },
  profileCard: {
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    gap: SPACING.xs,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  cardTitle: {
    fontSize: 20,
  },
  badge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.pill,
  },
  badgeText: {
    fontSize: 13,
  },
  cardSummary: {
    fontSize: 14,
    lineHeight: 20,
  },
});
