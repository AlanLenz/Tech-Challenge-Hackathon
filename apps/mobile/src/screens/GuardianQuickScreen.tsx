import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  FONT_FAMILIES,
  MIN_TOUCH_TARGET_DP,
  RADII,
  SPACING,
  resolveColorPalette,
} from '@parenting-tools/design-tokens';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'GuardianQuick'>;

export function GuardianQuickScreen({ route, navigation }: Props) {
  const { guardianName } = route.params;
  const palette = resolveColorPalette('light', false);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text
        style={[
          styles.title,
          { color: palette.textPrimary, fontFamily: FONT_FAMILIES.mobile.displayExtraBold },
        ]}
      >
        Área dos Pais · {guardianName}
      </Text>
      <Text
        style={[
          styles.subtitle,
          { color: palette.textSecondary, fontFamily: FONT_FAMILIES.mobile.standard },
        ]}
      >
        Identidade Azul-céu para acompanhamento rápido no celular: fila de confirmação e alertas
        prioritários.
      </Text>

      <View
        style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
      >
        <Text
          style={[
            styles.cardTitle,
            { color: palette.textPrimary, fontFamily: FONT_FAMILIES.mobile.display },
          ]}
        >
          Rotas configuradas para a equipe
        </Text>
        <Text
          style={[
            styles.cardText,
            { color: palette.textSecondary, fontFamily: FONT_FAMILIES.mobile.standard },
          ]}
        >
          Na Semana 6 serão plugados aqui os alertas prioritários (Preciso de ajuda) e aprovação
          idempotente via @parenting-tools/infra-firebase.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Voltar para seleção de perfil"
        onPress={() => navigation.goBack()}
        style={[styles.backButton, { backgroundColor: palette.primary }]}
      >
        <Text
          style={[
            styles.backButtonText,
            { color: palette.onPrimary, fontFamily: FONT_FAMILIES.mobile.standardBold },
          ]}
        >
          Voltar para Perfis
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
  card: {
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    borderWidth: 1,
    gap: SPACING.xs,
  },
  cardTitle: {
    fontSize: 18,
  },
  cardText: {
    fontSize: 14,
    lineHeight: 20,
  },
  backButton: {
    minHeight: MIN_TOUCH_TARGET_DP,
    borderRadius: RADII.pill,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  backButtonText: {
    fontSize: 16,
  },
});
