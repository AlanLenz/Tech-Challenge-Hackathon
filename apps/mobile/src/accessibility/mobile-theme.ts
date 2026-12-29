import {
  BASE_TYPE_SCALE,
  CHILD_TOUCH_TARGET_DP,
  FONT_FAMILIES,
  getScaledFontSize,
  MIN_TOUCH_TARGET_DP,
  MOTION,
  resolveColorPalette,
  type ColorPalette,
} from '@parenting-tools/design-tokens';
import type { AccessibilityPreferences } from '@parenting-tools/domain';

export interface MobileAccessibilityTheme {
  preferences: AccessibilityPreferences;
  palette: ColorPalette;
  fonts: {
    display: string;
    displayExtraBold: string;
    body: string;
    bodyBold: string;
  };
  letterSpacing: number;
  lineHeightMultiplier: number;
  scale: (basePx: number) => number;
  typeScale: {
    display: number;
    h1: number;
    h2: number;
    h3: number;
    childFeatured: number;
    bodyLarge: number;
    body: number;
    label: number;
    caption: number;
  };
  minTouchTargetDp: number;
  childTouchTargetDp: number;
  activeTouchTargetDp: number;
  borderWidth: number;
  animationDurationMs: number;
}

export function resolveMobileAccessibilityTheme(
  preferences: AccessibilityPreferences,
): MobileAccessibilityTheme {
  const palette = resolveColorPalette(preferences.theme, preferences.highContrast);
  const useDyslexia = preferences.dyslexiaFont;
  const scale = (basePx: number) => getScaledFontSize(basePx, preferences.fontScale);

  return {
    preferences,
    palette,
    fonts: {
      display: useDyslexia ? FONT_FAMILIES.mobile.dyslexiaBold : FONT_FAMILIES.mobile.display,
      displayExtraBold: useDyslexia
        ? FONT_FAMILIES.mobile.dyslexiaBold
        : FONT_FAMILIES.mobile.displayExtraBold,
      body: useDyslexia ? FONT_FAMILIES.mobile.dyslexia : FONT_FAMILIES.mobile.standard,
      bodyBold: useDyslexia ? FONT_FAMILIES.mobile.dyslexiaBold : FONT_FAMILIES.mobile.standardBold,
    },
    letterSpacing: useDyslexia ? 0.48 : 0,
    lineHeightMultiplier: useDyslexia ? 1.75 : 1.5,
    scale,
    typeScale: {
      display: scale(BASE_TYPE_SCALE.display),
      h1: scale(BASE_TYPE_SCALE.h1),
      h2: scale(BASE_TYPE_SCALE.h2),
      h3: scale(BASE_TYPE_SCALE.h3),
      childFeatured: scale(BASE_TYPE_SCALE.childFeatured),
      bodyLarge: scale(BASE_TYPE_SCALE.bodyLarge),
      body: scale(BASE_TYPE_SCALE.body),
      label: scale(BASE_TYPE_SCALE.label),
      caption: scale(BASE_TYPE_SCALE.caption),
    },
    minTouchTargetDp: MIN_TOUCH_TARGET_DP,
    childTouchTargetDp: CHILD_TOUCH_TARGET_DP,
    activeTouchTargetDp: preferences.simpleMode ? CHILD_TOUCH_TARGET_DP : MIN_TOUCH_TARGET_DP,
    borderWidth: preferences.highContrast ? 2 : 1,
    animationDurationMs: preferences.reducedMotion
      ? MOTION.reducedTransitionMs
      : MOTION.transitionMs,
  };
}
