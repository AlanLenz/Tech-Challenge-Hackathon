import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { RADII, SPACING } from '@parenting-tools/design-tokens';
import { useMobileAccessibility } from '../../accessibility/AccessibilityProvider';
import { TactileButton } from './TactileButton';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['C', '0', '⌫'],
] as const;

export function PinGateModal({
  visible,
  title = 'PIN do Responsável',
  subtitle = 'Digite o PIN de 4 números para acessar a Área dos Pais.',
  hint = 'PIN de demonstração: 1234',
  onVerify,
  onCancel,
  onSuccess,
}: {
  visible: boolean;
  title?: string;
  subtitle?: string;
  hint?: string;
  onVerify: (pin: string) => { ok: true } | { ok: false; error: string };
  onCancel: () => void;
  onSuccess: () => void;
}) {
  const { theme } = useMobileAccessibility();
  const { palette } = theme;
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleKey = (key: string) => {
    setError(null);
    if (key === 'C') {
      setDigits('');
      return;
    }
    if (key === '⌫') {
      setDigits((prev) => prev.slice(0, -1));
      return;
    }
    setDigits((prev) => (prev.length < 6 ? prev + key : prev));
  };

  const handleConfirm = () => {
    const result = onVerify(digits);
    if (result.ok) {
      setDigits('');
      setError(null);
      onSuccess();
      return;
    }
    setError(result.error);
    setDigits('');
  };

  const handleClose = () => {
    setDigits('');
    setError(null);
    onCancel();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={theme.preferences.reducedMotion ? 'none' : 'fade'}
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.dialog,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              borderWidth: theme.borderWidth,
            },
          ]}
        >
          <Text
            accessibilityRole="header"
            style={{
              color: palette.textPrimary,
              fontFamily: theme.fonts.displayExtraBold,
              fontSize: theme.typeScale.h2,
              textAlign: 'center',
            }}
          >
            🔒 {title}
          </Text>
          <Text
            style={{
              color: palette.textSecondary,
              fontFamily: theme.fonts.body,
              fontSize: theme.scale(15),
              textAlign: 'center',
            }}
          >
            {subtitle}
          </Text>
          <Text
            style={{
              color: palette.textSecondary,
              fontFamily: theme.fonts.bodyBold,
              fontSize: theme.scale(13),
              textAlign: 'center',
            }}
          >
            {hint}
          </Text>

          <View
            accessible
            accessibilityLabel={`PIN digitado: ${digits.length} números`}
            style={[
              styles.dotsRow,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
          >
            {[0, 1, 2, 3].map((slot) => (
              <Text
                key={slot}
                style={{
                  color: palette.textPrimary,
                  fontFamily: theme.fonts.displayExtraBold,
                  fontSize: 28,
                }}
              >
                {slot < digits.length ? '●' : '○'}
              </Text>
            ))}
          </View>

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
                  textAlign: 'center',
                }}
              >
                ⚠ {error}
              </Text>
            </View>
          ) : null}

          <View style={styles.keypad}>
            {KEYPAD_ROWS.map((row) => (
              <View key={row.join('-')} style={styles.row}>
                {row.map((key) => (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityLabel={
                      key === 'C'
                        ? 'Limpar PIN'
                        : key === '⌫'
                          ? 'Apagar último número'
                          : `Número ${key}`
                    }
                    onPress={() => handleKey(key)}
                    style={[
                      styles.key,
                      {
                        minHeight: Math.max(52, theme.minTouchTargetDp),
                        minWidth: theme.minTouchTargetDp,
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: palette.textPrimary,
                        fontFamily: theme.fonts.display,
                        fontSize: 22,
                      }}
                    >
                      {key}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ))}
          </View>

          <View style={styles.actions}>
            <TactileButton label="Cancelar" onPress={handleClose} style={styles.actionBtn} />
            <TactileButton
              label="Confirmar"
              iconSymbol="✓"
              variant="primary"
              onPress={handleConfirm}
              style={styles.actionBtn}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  dialog: {
    borderRadius: RADII.lg,
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  errorBox: {
    padding: SPACING.sm,
    borderRadius: RADII.sm,
  },
  keypad: { gap: SPACING.sm },
  row: { flexDirection: 'row', gap: SPACING.sm },
  key: {
    flex: 1,
    borderRadius: RADII.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionBtn: { flex: 1 },
});
