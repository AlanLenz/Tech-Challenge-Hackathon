import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PRODUCT_IDENTITY, RADII, SPACING } from '@parenting-tools/design-tokens';
import { useMobileAccessibility } from '../accessibility/AccessibilityProvider';
import { AccessibilityModal } from '../components/ui/AccessibilityModal';
import { PinGateModal } from '../components/ui/PinGateModal';
import { TactileButton } from '../components/ui/TactileButton';
import type { RootStackParamList } from '../navigation/types';
import { useMobileSession } from '../session/MobileSessionContext';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileSelector'>;

const AVATAR_SYMBOL: Record<string, string> = {
  sprout: '🌱',
  star: '⭐',
  dino: '🦕',
  planet: '🪐',
};

export function ProfileSelectorScreen({ navigation }: Props) {
  const { theme } = useMobileAccessibility();
  const { palette } = theme;
  const { childrenList, guardianSession, enterChildProfile, unlockGuardianWithPin } =
    useMobileSession();

  const [pinOpen, setPinOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={styles.header}>
        <Text
          style={{
            color: palette.textSecondary,
            fontFamily: theme.fonts.body,
            fontSize: theme.scale(13),
          }}
        >
          Família Silva · conectado por {guardianSession?.displayName ?? 'Responsável'}
        </Text>
        <Text
          accessibilityRole="header"
          style={{
            color: palette.textPrimary,
            fontFamily: theme.fonts.displayExtraBold,
            fontSize: theme.scale(32),
          }}
        >
          autonom<Text style={{ color: palette.accent }}>inhos</Text>
        </Text>
        <Text
          style={{
            color: palette.textSecondary,
            fontFamily: theme.fonts.body,
            fontSize: theme.scale(16),
            lineHeight: theme.scale(24),
          }}
        >
          {PRODUCT_IDENTITY.tagline} Escolha quem vai usar o aplicativo agora.
        </Text>
      </View>

      <View style={styles.list}>
        {childrenList.map((child) => {
          const firstName = child.name.split(' ')[0] || child.name;
          const symbol = AVATAR_SYMBOL[child.avatarIcon] ?? '🌟';
          const prefs = child.accessibilityPrefs;

          return (
            <Pressable
              key={child.id}
              accessibilityRole="button"
              accessibilityLabel={`Entrar como ${child.name}, ${child.age} anos`}
              onPress={() => {
                enterChildProfile(child.id);
                navigation.navigate('ChildHome', { childId: child.id });
              }}
              style={({ pressed }) => [
                styles.childCard,
                {
                  minHeight: theme.childTouchTargetDp + SPACING.xl,
                  backgroundColor: palette.surface,
                  borderColor: palette.accent,
                  borderWidth: theme.preferences.highContrast ? 2 : 1,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <View style={[styles.avatarCircle, { backgroundColor: palette.accentSoft }]}>
                <Text style={styles.avatarEmoji}>{symbol}</Text>
              </View>
              <View style={styles.childInfo}>
                <Text
                  style={{
                    color: palette.textPrimary,
                    fontFamily: theme.fonts.display,
                    fontSize: theme.scale(22),
                  }}
                >
                  {firstName}
                </Text>
                <Text
                  style={{
                    color: palette.textSecondary,
                    fontFamily: theme.fonts.body,
                    fontSize: theme.scale(14),
                  }}
                >
                  {child.age} anos · {prefs.simpleMode ? 'Modo Simples' : 'Modo Padrão'} ·{' '}
                  {Math.round(prefs.fontScale * 100)}%{prefs.dyslexiaFont ? ' · Lexend' : ''}
                </Text>
              </View>
              <View style={[styles.enterPill, { backgroundColor: palette.accentSoft }]}>
                <Text
                  style={{
                    color: palette.accentOnSoft,
                    fontFamily: theme.fonts.bodyBold,
                    fontSize: theme.scale(14),
                  }}
                >
                  Entrar →
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
        <TactileButton
          label="Visão Rápida do Responsável (PIN)"
          iconSymbol="🔒"
          variant="primary"
          onPress={() => setPinOpen(true)}
        />
        <TactileButton
          label="Preferências de Acessibilidade"
          iconSymbol="♿"
          variant="secondary"
          onPress={() => setPrefsOpen(true)}
        />
      </View>

      <PinGateModal
        visible={pinOpen}
        onVerify={unlockGuardianWithPin}
        onCancel={() => setPinOpen(false)}
        onSuccess={() => {
          setPinOpen(false);
          navigation.navigate('GuardianQuick');
        }}
      />

      <AccessibilityModal visible={prefsOpen} onClose={() => setPrefsOpen(false)} />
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
  list: {
    gap: SPACING.md,
  },
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.lg,
    borderRadius: RADII.lg,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: RADII.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEmoji: {
    fontSize: 28,
  },
  childInfo: {
    flex: 1,
    gap: SPACING.xs,
  },
  enterPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
  },
  footer: {
    gap: SPACING.sm,
    paddingTop: SPACING.sm,
  },
});
