export const MIN_TOUCH_TARGET_DP = 48;
export const CHILD_TOUCH_TARGET_DP = 64;
export const MIN_TOUCH_GAP_DP = 8;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  touchGuardian: 48,
  touchChild: 64,
} as const;

export const RADII = {
  sm: 8,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

export const MOTION = {
  transitionMs: 250,
  reducedTransitionMs: 0,
  celebrationMaxMs: 1200,
} as const;
