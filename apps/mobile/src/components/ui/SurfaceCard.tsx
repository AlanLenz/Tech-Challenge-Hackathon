import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { RADII, SPACING } from '@parenting-tools/design-tokens';
import { useMobileAccessibility } from '../../accessibility/AccessibilityProvider';

export interface SurfaceCardProps {
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  highlighted?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function SurfaceCard({
  title,
  children,
  action,
  highlighted = false,
  style,
}: SurfaceCardProps) {
  const { theme } = useMobileAccessibility();
  const { palette } = theme;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: highlighted ? palette.accent : palette.border,
          borderWidth: highlighted ? 2 : theme.borderWidth,
        },
        style,
      ]}
    >
      {title ? (
        <View style={styles.header}>
          <Text
            accessibilityRole="header"
            style={[
              styles.title,
              {
                color: palette.textPrimary,
                fontFamily: theme.fonts.display,
                fontSize: theme.typeScale.h3,
                letterSpacing: theme.letterSpacing,
              },
            ]}
          >
            {title}
          </Text>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    gap: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  title: {
    flexShrink: 1,
  },
});
