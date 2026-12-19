'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  type AccessibilityPreferences,
} from '@parenting-tools/domain';
import { applyPreferencesToElement } from './apply-preferences';

export type SetPreference = <K extends keyof AccessibilityPreferences>(
  key: K,
  value: AccessibilityPreferences[K],
) => void;

interface AccessibilityContextValue {
  preferences: AccessibilityPreferences;
  setPreference: SetPreference;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

// useLayoutEffect avoids a flash of the previous theme, but warns during SSR.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export interface AccessibilityProviderProps {
  children: ReactNode;
  /** Whose preferences these are. Changing it reloads `initialPreferences`. */
  profileKey?: string;
  initialPreferences?: AccessibilityPreferences;
  /** Persists a change. The UI has already been updated when this is called. */
  onPreferenceChange?: (patch: Partial<AccessibilityPreferences>) => void;
}

export function AccessibilityProvider({
  children,
  profileKey = 'default',
  initialPreferences = DEFAULT_ACCESSIBILITY_PREFERENCES,
  onPreferenceChange,
}: AccessibilityProviderProps) {
  const [state, setState] = useState({ profileKey, preferences: initialPreferences });

  // Adjusting state during render keeps the children mounted (and focus in place).
  if (state.profileKey !== profileKey) {
    setState({ profileKey, preferences: initialPreferences });
  }
  const { preferences } = state;

  useIsomorphicLayoutEffect(() => {
    applyPreferencesToElement(document.documentElement, preferences);
  }, [preferences]);

  const setPreference = useCallback<SetPreference>(
    (key, value) => {
      setState((prev) => ({ ...prev, preferences: { ...prev.preferences, [key]: value } }));
      onPreferenceChange?.({ [key]: value });
    },
    [onPreferenceChange],
  );

  const value = useMemo(() => ({ preferences, setPreference }), [preferences, setPreference]);

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

export function useAccessibility(): AccessibilityContextValue {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used inside <AccessibilityProvider>.');
  }
  return context;
}
