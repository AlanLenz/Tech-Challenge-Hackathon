import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  type AccessibilityPreferences,
} from '@parenting-tools/domain';
import { resolveMobileAccessibilityTheme, type MobileAccessibilityTheme } from './mobile-theme';

export type SetMobilePreference = <K extends keyof AccessibilityPreferences>(
  key: K,
  value: AccessibilityPreferences[K],
) => void;

interface MobileAccessibilityContextValue {
  preferences: AccessibilityPreferences;
  theme: MobileAccessibilityTheme;
  setPreference: SetMobilePreference;
  replacePreferences: (next: AccessibilityPreferences) => void;
}

const MobileAccessibilityContext = createContext<MobileAccessibilityContextValue | null>(null);

export interface AccessibilityProviderProps {
  children: ReactNode;
  initialPreferences?: AccessibilityPreferences;
  onPreferenceChange?: (patch: Partial<AccessibilityPreferences>) => void;
}

export function AccessibilityProvider({
  children,
  initialPreferences = DEFAULT_ACCESSIBILITY_PREFERENCES,
  onPreferenceChange,
}: AccessibilityProviderProps) {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(initialPreferences);

  const setPreference = useCallback<SetMobilePreference>(
    (key, value) => {
      setPreferences((prev) => ({ ...prev, [key]: value }));
      onPreferenceChange?.({ [key]: value });
    },
    [onPreferenceChange],
  );

  const replacePreferences = useCallback((next: AccessibilityPreferences) => {
    setPreferences({ ...next });
  }, []);

  const theme = useMemo(() => resolveMobileAccessibilityTheme(preferences), [preferences]);

  const value = useMemo(
    () => ({ preferences, theme, setPreference, replacePreferences }),
    [preferences, theme, setPreference, replacePreferences],
  );

  return (
    <MobileAccessibilityContext.Provider value={value}>
      {children}
    </MobileAccessibilityContext.Provider>
  );
}

export function useMobileAccessibility(): MobileAccessibilityContextValue {
  const context = useContext(MobileAccessibilityContext);
  if (!context) {
    throw new Error('useMobileAccessibility must be used inside <AccessibilityProvider>.');
  }
  return context;
}
