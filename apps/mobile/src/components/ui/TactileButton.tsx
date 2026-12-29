import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { RADII, SPACING } from '@parenting-tools/design-tokens';
import { useMobileAccessibility } from '../../accessibility/AccessibilityProvider';

export type TactileButtonVariant = 'primary' | 'accent' | 'secondary' | 'help';
export type TactileButtonSize = 'md' | 'child';

export interface TactileButtonProps {
  label: string;
  onPress: () => void;
  variant?: TactileButtonVariant;
  size?: TactileButtonSize;
  iconSymbol?: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Accessible tactile button enforcing >= 48x48dp (64dp in child/Simple Mode)
 * with explicit label, role, state, and non-color-only symbol cue.
 */
export function TactileButton({
  label,
  onPress,
  variant = 'secondary',
  size = 'md',
  iconSymbol,
  accessibilityLabel,
  disabled = false,
  selected,
  style,
}: TactileButtonProps) {
  const { theme } = useMobileAccessibility();
  const { palette } = theme;

  const isChildSize = size === 'child' || theme.preferences.simpleMode;
  const minHeight = isChildSize ? theme.childTouchTargetDp : theme.minTouchTargetDp;

  const variantColors = {
    primary: {
      bg: palette.primary,
      border: palette.primary,
      text: palette.onPrimary,
    },
    accent: {
      bg: palette.accent,
      border: palette.accent,
      text: palette.onAccent,
    },
    secondary: {
      bg: palette.surface,
      border: palette.border,
      text: palette.textPrimary,
    },
    help: {
      bg: palette.helpSoft,
      border: palette.help,
      text: palette.helpOnSoft,
    },
  }[variant];

  const fontSize = isChildSize ? theme.scale(18) : theme.scale(16);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled, ...(selected !== undefined ? { selected } : {}) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight,
          minWidth: theme.minTouchTargetDp,
          backgroundColor: variantColors.bg,
          borderColor: variantColors.border,
          borderWidth: theme.preferences.highContrast ? 2 : variant === 'secondary' ? 1 : 2,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          {
            color: variantColors.text,
            fontFamily: isChildSize ? theme.fonts.display : theme.fonts.bodyBold,
            fontSize,
            letterSpacing: theme.letterSpacing,
          },
        ]}
      >
        {iconSymbol ? `${iconSymbol}  ${label}` : label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    textAlign: 'center',
  },
});
