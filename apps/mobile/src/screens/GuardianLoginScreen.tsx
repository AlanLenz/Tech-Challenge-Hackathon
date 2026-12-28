import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PRODUCT_IDENTITY, RADII, SPACING } from '@parenting-tools/design-tokens';
import { useMobileAccessibility } from '../accessibility/AccessibilityProvider';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { TactileButton } from '../components/ui/TactileButton';
import { useMobileSession } from '../session/MobileSessionContext';

export function GuardianLoginScreen() {
  const { theme } = useMobileAccessibility();
  const { palette } = theme;
  const { signInGuardian, store } = useMobileSession();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    const result = signInGuardian(email, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
  };

  const handleDemoFill = () => {
    setEmail('ana@silva.dev');
    setPassword('Demo1234!');
    setError(null);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text
          style={{
            color: palette.textSecondary,
            fontFamily: theme.fonts.body,
            fontSize: theme.scale(13),
          }}
        >
          {PRODUCT_IDENTITY.organization}
        </Text>
        <Text
          accessibilityRole="header"
          style={{
            color: palette.textPrimary,
            fontFamily: theme.fonts.displayExtraBold,
            fontSize: theme.scale(34),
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
          Login inicial do responsável para vincular este aparelho à família.
        </Text>
      </View>

      <SurfaceCard title="Vincular aparelho da família">
        {error ? (
          <View
            accessibilityRole="alert"
            style={[styles.errorBox, { backgroundColor: palette.warningBg }]}
          >
            <Text
              style={{
                color: palette.warningText,
                fontFamily: theme.fonts.bodyBold,
                fontSize: theme.scale(14),
              }}
            >
              ⚠ {error}
            </Text>
          </View>
        ) : null}

        <View style={styles.field}>
          <Text
            style={{
              color: palette.textPrimary,
              fontFamily: theme.fonts.bodyBold,
              fontSize: theme.scale(15),
            }}
          >
            E-mail do responsável
          </Text>
          <TextInput
            accessibilityLabel="E-mail do responsável"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="ana@silva.dev"
            placeholderTextColor={palette.textSecondary}
            style={[
              styles.input,
              {
                minHeight: theme.minTouchTargetDp,
                backgroundColor: palette.background,
                borderColor: palette.border,
                color: palette.textPrimary,
                fontFamily: theme.fonts.body,
                fontSize: theme.scale(16),
              },
            ]}
          />
        </View>

        <View style={styles.field}>
          <Text
            style={{
              color: palette.textPrimary,
              fontFamily: theme.fonts.bodyBold,
              fontSize: theme.scale(15),
            }}
          >
            Senha
          </Text>
          <TextInput
            accessibilityLabel="Senha"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholder="Sua senha"
            placeholderTextColor={palette.textSecondary}
            style={[
              styles.input,
              {
                minHeight: theme.minTouchTargetDp,
                backgroundColor: palette.background,
                borderColor: palette.border,
                color: palette.textPrimary,
                fontFamily: theme.fonts.body,
                fontSize: theme.scale(16),
              },
            ]}
          />
        </View>

        <TactileButton
          label={store ? 'Entrar e vincular família' : 'Carregando dados…'}
          iconSymbol="✓"
          variant="primary"
          disabled={!store}
          onPress={handleSubmit}
        />

        <TactileButton
          label="Preencher demo (Ana · Família Silva)"
          iconSymbol="✨"
          variant="secondary"
          onPress={handleDemoFill}
        />
      </SurfaceCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.xl,
    gap: SPACING.lg,
    justifyContent: 'center',
    flexGrow: 1,
  },
  header: {
    gap: SPACING.xs,
  },
  field: {
    gap: SPACING.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  errorBox: {
    padding: SPACING.md,
    borderRadius: RADII.sm,
  },
});
