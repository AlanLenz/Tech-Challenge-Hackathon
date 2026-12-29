import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { updateChildAccessibilityPrefs } from '@parenting-tools/application';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  type AccessibilityPreferences,
  type ChildProfile,
  type InMemoryStore,
} from '@parenting-tools/domain';
import { AccessibilityProvider } from '../accessibility/AccessibilityProvider';
import {
  authenticateMobileGuardian,
  createMobileDemoStore,
  MOBILE_DEMO_FAMILY_ID,
  MOBILE_DEMO_GUARDIAN_PIN,
  verifyGuardianPin,
  type MobileGuardianCredential,
} from './mobile-family-store';

interface MobileSessionContextValue {
  store: InMemoryStore | null;
  familyId: string;
  guardianSession: MobileGuardianCredential | null;
  childrenList: ChildProfile[];
  activeChild: ChildProfile | null;
  guardianPin: string;
  signInGuardian: (email: string, password: string) => { ok: true } | { ok: false; error: string };
  signOutDevice: () => void;
  enterChildProfile: (childId: string) => ChildProfile | null;
  clearActiveChild: () => void;
  unlockGuardianWithPin: (pin: string) => { ok: true } | { ok: false; error: string };
  refreshChildren: () => Promise<void>;
}

const MobileSessionContext = createContext<MobileSessionContextValue | null>(null);

export function MobileSessionProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<InMemoryStore | null>(null);
  const [guardianSession, setGuardianSession] = useState<MobileGuardianCredential | null>(null);
  const [childrenList, setChildrenList] = useState<ChildProfile[]>([]);
  const [activeChildId, setActiveChildId] = useState<string | null>(null);
  const [activePrefs, setActivePrefs] = useState<AccessibilityPreferences>(
    DEFAULT_ACCESSIBILITY_PREFERENCES,
  );

  useEffect(() => {
    let cancelled = false;
    void createMobileDemoStore().then(async (nextStore) => {
      const list = await nextStore.families.listChildren(MOBILE_DEMO_FAMILY_ID);
      if (!cancelled) {
        setStore(nextStore);
        setChildrenList(list);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshChildren = useCallback(async () => {
    if (!store) return;
    const list = await store.families.listChildren(MOBILE_DEMO_FAMILY_ID);
    setChildrenList(list);
  }, [store]);

  const activeChild = useMemo(
    () => (activeChildId ? (childrenList.find((c) => c.id === activeChildId) ?? null) : null),
    [childrenList, activeChildId],
  );

  const signInGuardian = useCallback((email: string, password: string) => {
    const result = authenticateMobileGuardian(email, password);
    if (!result.ok) {
      return result;
    }
    setGuardianSession(result.guardian);
    return { ok: true as const };
  }, []);

  const signOutDevice = useCallback(() => {
    setGuardianSession(null);
    setActiveChildId(null);
    setActivePrefs(DEFAULT_ACCESSIBILITY_PREFERENCES);
  }, []);

  const enterChildProfile = useCallback(
    (childId: string): ChildProfile | null => {
      const found = childrenList.find((c) => c.id === childId) ?? null;
      if (found) {
        setActiveChildId(found.id);
        setActivePrefs({ ...found.accessibilityPrefs });
      }
      return found;
    },
    [childrenList],
  );

  const clearActiveChild = useCallback(() => {
    setActiveChildId(null);
    setActivePrefs(DEFAULT_ACCESSIBILITY_PREFERENCES);
  }, []);

  const unlockGuardianWithPin = useCallback(
    (pin: string) => verifyGuardianPin(pin, MOBILE_DEMO_GUARDIAN_PIN),
    [],
  );

  const persistPreferenceChange = useCallback(
    (patch: Partial<AccessibilityPreferences>) => {
      setActivePrefs((prev) => ({ ...prev, ...patch }));
      if (!store || !activeChild) return;
      void updateChildAccessibilityPrefs(store, {
        familyId: MOBILE_DEMO_FAMILY_ID,
        actorUid: activeChild.authUid ?? `${activeChild.id}-uid`,
        childId: activeChild.id,
        prefs: patch,
        nowIso: new Date().toISOString(),
      }).then(() => refreshChildren());
    },
    [store, activeChild, refreshChildren],
  );

  const value = useMemo<MobileSessionContextValue>(
    () => ({
      store,
      familyId: MOBILE_DEMO_FAMILY_ID,
      guardianSession,
      childrenList,
      activeChild,
      guardianPin: MOBILE_DEMO_GUARDIAN_PIN,
      signInGuardian,
      signOutDevice,
      enterChildProfile,
      clearActiveChild,
      unlockGuardianWithPin,
      refreshChildren,
    }),
    [
      store,
      guardianSession,
      childrenList,
      activeChild,
      signInGuardian,
      signOutDevice,
      enterChildProfile,
      clearActiveChild,
      unlockGuardianWithPin,
      refreshChildren,
    ],
  );

  return (
    <MobileSessionContext.Provider value={value}>
      <AccessibilityProvider
        key={activeChildId ?? 'guardian-device'}
        initialPreferences={activePrefs}
        onPreferenceChange={persistPreferenceChange}
      >
        {children}
      </AccessibilityProvider>
    </MobileSessionContext.Provider>
  );
}

export function useMobileSession(): MobileSessionContextValue {
  const context = useContext(MobileSessionContext);
  if (!context) {
    throw new Error('useMobileSession must be used inside <MobileSessionProvider>.');
  }
  return context;
}
