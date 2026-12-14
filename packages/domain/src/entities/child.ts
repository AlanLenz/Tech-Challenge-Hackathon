export type FontScale = 1 | 1.15 | 1.3 | 1.5;

export type ThemeMode = 'light' | 'dark';

export interface AccessibilityPreferences {
  /** 4 scalable font levels: 100%, 115%, 130%, 150%. */
  fontScale: FontScale;
  /** Light or Dark theme. */
  theme: ThemeMode;
  /** High-contrast override (>= 7:1 WCAG AAA target). */
  highContrast: boolean;
  /** Enables dyslexia-friendly typeface (Lexend / OpenDyslexic). */
  dyslexiaFont: boolean;
  /** Simple Mode hides secondary metrics and emphasizes 1 card at a time. */
  simpleMode: boolean;
  /** Reduces animations/confetti. */
  reducedMotion: boolean;
  /** Controls in-app feedback sounds. */
  soundEnabled: boolean;
}

export const DEFAULT_ACCESSIBILITY_PREFERENCES: AccessibilityPreferences = {
  fontScale: 1,
  theme: 'light',
  highContrast: false,
  dyslexiaFont: false,
  simpleMode: false,
  reducedMotion: false,
  soundEnabled: true,
};

export interface ChildProfile {
  id: string;
  familyId: string;
  /** Linked Firebase Auth UID for child session (PIN-bound). */
  authUid?: string;
  name: string;
  age: number;
  avatarIcon: string;
  /** 4-6 digit PIN hash or salted token used for child profile switching. */
  pinHash: string;
  accessibilityPrefs: AccessibilityPreferences;
  createdAt: string;
  updatedAt: string;
}
