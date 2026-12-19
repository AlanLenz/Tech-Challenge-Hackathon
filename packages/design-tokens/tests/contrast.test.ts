import { describe, expect, it } from 'vitest';
import { COLOR_PALETTES, getContrastRatio } from '../src/index.js';

describe('Autonominhos Design Tokens WCAG Contrast Compliance', () => {
  it('ensures light and dark themes meet WCAG AA (>= 4.5:1)', () => {
    for (const variant of ['light', 'dark'] as const) {
      const p = COLOR_PALETTES[variant];
      expect(getContrastRatio(p.textPrimary, p.background)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.textPrimary, p.surface)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.textSecondary, p.background)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.textSecondary, p.surface)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.onPrimary, p.primary)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.onAccent, p.accent)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.onHelp, p.help)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.achievementText, p.achievementBg)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.warningText, p.warningBg)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.primaryOnSoft, p.primarySoft)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.accentOnSoft, p.accentSoft)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(p.helpOnSoft, p.helpSoft)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('ensures high-contrast themes meet WCAG AAA (>= 7.0:1)', () => {
    for (const variant of ['high-contrast-light', 'high-contrast-dark'] as const) {
      const p = COLOR_PALETTES[variant];
      expect(getContrastRatio(p.textPrimary, p.background)).toBeGreaterThanOrEqual(7.0);
      expect(getContrastRatio(p.textPrimary, p.surface)).toBeGreaterThanOrEqual(7.0);
      expect(getContrastRatio(p.textSecondary, p.surface)).toBeGreaterThanOrEqual(7.0);
      expect(getContrastRatio(p.onPrimary, p.primary)).toBeGreaterThanOrEqual(7.0);
      expect(getContrastRatio(p.onAccent, p.accent)).toBeGreaterThanOrEqual(7.0);
      expect(getContrastRatio(p.onHelp, p.help)).toBeGreaterThanOrEqual(7.0);
      expect(getContrastRatio(p.achievementText, p.achievementBg)).toBeGreaterThanOrEqual(7.0);
      expect(getContrastRatio(p.warningText, p.warningBg)).toBeGreaterThanOrEqual(7.0);
      expect(getContrastRatio(p.primaryOnSoft, p.primarySoft)).toBeGreaterThanOrEqual(7.0);
      expect(getContrastRatio(p.accentOnSoft, p.accentSoft)).toBeGreaterThanOrEqual(7.0);
      expect(getContrastRatio(p.helpOnSoft, p.helpSoft)).toBeGreaterThanOrEqual(7.0);
    }
  });
});
