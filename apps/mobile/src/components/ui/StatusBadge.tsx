import { StyleSheet, Text, View } from 'react-native';
import { RADII, SPACING } from '@parenting-tools/design-tokens';
import type { TaskStatus } from '@parenting-tools/domain';
import { useMobileAccessibility } from '../../accessibility/AccessibilityProvider';

type Tone = 'neutral' | 'done' | 'active' | 'help' | 'attention';

export const MOBILE_STATUS_PRESENTATION: Record<
  TaskStatus,
  { label: string; symbol: string; tone: Tone }
> = {
  PENDING: { label: 'Pendente', symbol: '⏳', tone: 'attention' },
  IN_PROGRESS: { label: 'Fazendo agora', symbol: '▶', tone: 'active' },
  PAUSED: { label: 'Pausada', symbol: '⏸', tone: 'neutral' },
  HELP_REQUESTED: { label: 'Pediu ajuda', symbol: '✋', tone: 'help' },
  SKIPPED_BY_CHOICE: { label: 'Não escolhida', symbol: '⏭', tone: 'neutral' },
  EXPIRED: { label: 'Encerrada', symbol: '⌛', tone: 'neutral' },
  AWAITING_CONFIRMATION: { label: 'Aguardando confirmação', symbol: '📅', tone: 'active' },
  COMPLETED: { label: 'Feito', symbol: '✓', tone: 'done' },
  NEEDS_REVISION: { label: 'Vamos revisar', symbol: '✎', tone: 'attention' },
  REVISED: { label: 'Aprovação revista', symbol: '↺', tone: 'neutral' },
};

/**
 * Status is never conveyed by color alone: every badge renders symbol + text label.
 */
export function StatusBadge({ status }: { status: TaskStatus }) {
  const { theme } = useMobileAccessibility();
  const { palette } = theme;
  const info = MOBILE_STATUS_PRESENTATION[status];

  const colors = {
    neutral: { bg: palette.surfaceMuted, text: palette.textSecondary },
    done: { bg: palette.accentSoft, text: palette.accentOnSoft },
    active: { bg: palette.primarySoft, text: palette.primaryOnSoft },
    help: { bg: palette.helpSoft, text: palette.helpOnSoft },
    attention: { bg: palette.warningBg, text: palette.warningText },
  }[info.tone];

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Status: ${info.label}`}
      style={[
        styles.badge,
        {
          backgroundColor: colors.bg,
          borderColor: theme.preferences.highContrast ? colors.text : 'transparent',
          borderWidth: theme.preferences.highContrast ? 1 : 0,
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            color: colors.text,
            fontFamily: theme.fonts.bodyBold,
            fontSize: theme.scale(14),
            letterSpacing: theme.letterSpacing,
          },
        ]}
      >
        {info.symbol} {info.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADII.pill,
  },
  text: {
    lineHeight: 20,
  },
});
