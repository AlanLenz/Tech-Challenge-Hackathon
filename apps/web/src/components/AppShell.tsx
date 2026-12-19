'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { updateChildAccessibilityPrefs } from '@parenting-tools/application';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  type AccessibilityPreferences,
  type InMemoryStore,
} from '@parenting-tools/domain';
import { AccessibilityProvider } from '@/accessibility/AccessibilityProvider';
import {
  createDemoStore,
  DEMO_FAMILY_ID,
  DEMO_PROFILES,
  type DemoProfile,
} from '@/demo/demo-family';
import { AccessibilityPanel } from './AccessibilityPanel';
import { AutonominhosLogo } from './AutonominhosLogo';
import { ChildDay } from './ChildDay';
import { GuardianDashboard } from './GuardianDashboard';
import { Drawer } from './ui/Dialog';
import { Icon } from './ui/Icon';

interface Session {
  profile: DemoProfile;
  preferences: AccessibilityPreferences;
}

const NAV_ITEM =
  'flex min-h-12 w-full items-center gap-3 rounded-[12px] px-3 text-left font-semibold leading-5';

export function AppShell() {
  const [store, setStore] = useState<InMemoryStore | null>(null);
  const [session, setSession] = useState<Session>({
    profile: DEMO_PROFILES[0],
    preferences: DEFAULT_ACCESSIBILITY_PREFERENCES,
  });
  const [panelOpen, setPanelOpen] = useState(false);
  // Guardians have no preferences in the domain model, so theirs only live in this session.
  const guardianPrefs = useRef(DEFAULT_ACCESSIBILITY_PREFERENCES);
  const latestRequest = useRef<string>(DEMO_PROFILES[0].id);

  useEffect(() => {
    let cancelled = false;
    void createDemoStore().then((next) => {
      if (!cancelled) setStore(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectProfile = async (profileId: string) => {
    const profile = DEMO_PROFILES.find((item) => item.id === profileId);
    if (!store || !profile) return;
    latestRequest.current = profile.id;

    const child = profile.childId
      ? await store.families.getChild(DEMO_FAMILY_ID, profile.childId)
      : null;
    if (latestRequest.current !== profile.id) return;
    setSession({ profile, preferences: child?.accessibilityPrefs ?? guardianPrefs.current });
  };

  const { profile } = session;
  const isGuardian = profile.childId === null;
  const savePreferences = useCallback(
    (patch: Partial<AccessibilityPreferences>) => {
      if (!profile.childId) {
        guardianPrefs.current = { ...guardianPrefs.current, ...patch };
      } else if (store) {
        void updateChildAccessibilityPrefs(store, {
          familyId: DEMO_FAMILY_ID,
          actorUid: profile.uid,
          childId: profile.childId,
          prefs: patch,
          nowIso: new Date().toISOString(),
        });
      }
    },
    [store, profile],
  );

  return (
    <AccessibilityProvider
      profileKey={profile.id}
      initialPreferences={session.preferences}
      onPreferenceChange={savePreferences}
    >
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-full bg-surface px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Pular para o conteúdo
      </a>

      <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        {/* Figma "Web · Painel da semana / Menu". */}
        <header className="flex flex-col gap-4 border-b-[length:var(--border-width)] border-border bg-surface px-4 py-5 lg:sticky lg:top-0 lg:h-screen lg:gap-6 lg:overflow-y-auto lg:border-b-0 lg:border-r-[length:var(--border-width)] lg:py-7">
          <div className="px-2">
            <AutonominhosLogo size="sm" />
          </div>

          <nav aria-label="Principal">
            <ul className="flex flex-wrap gap-1.5 lg:flex-col">
              <li>
                <a
                  href="#conteudo"
                  aria-current="page"
                  className={`${NAV_ITEM} bg-primary-soft text-primary-ink`}
                >
                  <Icon name={isGuardian ? 'calendar' : 'morning'} />
                  {isGuardian ? 'Painel da família' : 'Meu dia'}
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setPanelOpen(true)}
                  className={`${NAV_ITEM} text-ink hover:bg-surface-muted`}
                >
                  <Icon name="accessibility" className="h-[1.5em] w-[1.5em] text-ink-muted" />
                  Preferências
                </button>
              </li>
            </ul>
          </nav>

          <label className="flex flex-col gap-2 px-2 text-sm font-semibold text-ink lg:mt-auto">
            <span className="flex items-center gap-2">
              <Icon name="family" className="h-[1.25em] w-[1.25em] text-ink-muted" />
              Ver como (demonstração)
            </span>
            <select
              value={profile.id}
              disabled={!store}
              onChange={(event) => void selectProfile(event.target.value)}
              className="min-h-[var(--touch-target)] rounded-full border-2 border-ink-muted bg-surface px-4 text-base text-ink"
            >
              {DEMO_PROFILES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </header>

        <main
          id="conteudo"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl px-6 py-8 lg:px-10 lg:py-9"
        >
          {!store ? (
            <p role="status" className="text-ink-muted">
              Carregando dados de demonstração…
            </p>
          ) : isGuardian ? (
            <GuardianDashboard key={profile.id} store={store} profile={profile} />
          ) : (
            <ChildDay key={profile.id} store={store} profile={profile} />
          )}
        </main>
      </div>

      <Drawer
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        title="Preferências"
        description={`As mudanças de ${profile.name} valem na hora.`}
      >
        <AccessibilityPanel />
      </Drawer>
    </AccessibilityProvider>
  );
}
