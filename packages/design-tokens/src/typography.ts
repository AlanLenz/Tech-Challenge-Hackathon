import type { FontScale } from '@parenting-tools/domain';

export const FONT_SCALES: readonly FontScale[] = [1, 1.15, 1.3, 1.5] as const;

export const FONT_SCALE_LABELS: Record<FontScale, { code: 'P' | 'M' | 'G' | 'GG'; label: string }> =
  {
    1: { code: 'M', label: '100% · Padrão' },
    1.15: { code: 'G', label: '115% · Médio+' },
    1.3: { code: 'G', label: '130% · Grande' },
    1.5: { code: 'GG', label: '150% · Muito grande' },
  };

export const THEME_MODES = ['light', 'dark'] as const;

export const FONT_FAMILIES = {
  web: {
    display: 'var(--font-nunito), "Nunito", system-ui, -apple-system, sans-serif',
    standard:
      'var(--font-atkinson), "Atkinson Hyperlegible Next", system-ui, -apple-system, sans-serif',
    dyslexia: 'var(--font-lexend), "Lexend", "OpenDyslexic", system-ui, -apple-system, sans-serif',
  },
  mobile: {
    display: 'Nunito_700Bold',
    displayExtraBold: 'Nunito_800ExtraBold',
    standard: 'AtkinsonHyperlegibleNext_400Regular',
    standardBold: 'AtkinsonHyperlegibleNext_600SemiBold',
    dyslexia: 'Lexend_400Regular',
    dyslexiaBold: 'Lexend_600SemiBold',
  },
} as const;

export const BASE_TYPE_SCALE = {
  display: 40,
  h1: 32,
  h2: 24,
  h3: 20,
  childFeatured: 28,
  bodyLarge: 18,
  body: 16,
  label: 16,
  caption: 14,
} as const;

export function getScaledFontSize(basePx: number, scale: FontScale): number {
  return Math.round(basePx * scale * 100) / 100;
}
