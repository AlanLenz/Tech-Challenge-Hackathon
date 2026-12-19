import type { AccessibilityPreferences } from '@parenting-tools/domain';
import { resolveColorPalette } from './colors.js';
import { MOTION } from './spacing.js';
import { FONT_FAMILIES } from './typography.js';

export function buildThemeCssVariables(prefs: AccessibilityPreferences): Record<string, string> {
  const palette = resolveColorPalette(prefs.theme, prefs.highContrast);
  const bodyFontFamily = prefs.dyslexiaFont
    ? FONT_FAMILIES.web.dyslexia
    : FONT_FAMILIES.web.standard;
  const displayFontFamily = prefs.dyslexiaFont
    ? FONT_FAMILIES.web.dyslexia
    : FONT_FAMILIES.web.display;

  return {
    '--bg-base': palette.background,
    '--bg-superficie': palette.surface,
    '--bg-suave': palette.surfaceMuted,
    '--borda-padrao': palette.border,
    '--texto-principal': palette.textPrimary,
    '--texto-secundario': palette.textSecondary,
    '--marca-pais': palette.primary,
    '--marca-pais-suave': palette.primarySoft,
    '--marca-pais-texto': palette.primaryOnSoft,
    '--marca-crianca': palette.accent,
    '--marca-crianca-suave': palette.accentSoft,
    '--marca-crianca-texto': palette.accentOnSoft,
    '--texto-sobre-marca': palette.onPrimary,
    '--texto-sobre-crianca': palette.onAccent,
    '--ajuda-principal': palette.help,
    '--ajuda-suave': palette.helpSoft,
    '--ajuda-texto': palette.helpOnSoft,
    '--texto-sobre-ajuda': palette.onHelp,
    '--conquista-suave': palette.achievementBg,
    '--conquista-sol': palette.achievementSolid,
    '--conquista-texto': palette.achievementText,
    '--status-feito': palette.accent,
    '--status-pendente': palette.warningText,
    '--status-pendente-suave': palette.warningBg,
    '--foco-anel': palette.focusRing,
    '--periodo-manha': palette.periodMorning,
    '--periodo-tarde': palette.periodAfternoon,
    '--periodo-noite': palette.periodNight,
    '--periodo-noite-texto': palette.periodNightText,
    '--font-display': displayFontFamily,
    '--font-body': bodyFontFamily,
    '--font-scale': String(prefs.fontScale),
    '--letter-spacing': prefs.dyslexiaFont ? '0.03em' : '0em',
    '--line-height': prefs.dyslexiaFont ? '1.75' : '1.5',
    '--border-width': prefs.highContrast ? '2px' : '1px',
    '--transition-duration': prefs.reducedMotion
      ? `${MOTION.reducedTransitionMs}ms`
      : `${MOTION.transitionMs}ms`,
  };
}
