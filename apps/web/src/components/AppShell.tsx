'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { updateChildAccessibilityPrefs } from '@parenting-tools/application';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  type AccessibilityPreferences,
  type ChildProfile,
  type FamilyInvite,
  type FamilyMember,
  type InMemoryStore,
} from '@parenting-tools/domain';
import { AccessibilityProvider } from '@/accessibility/AccessibilityProvider';
import { InMemoryAuthDirectory, type AuthAccount } from '@/auth/in-memory-auth';
import {
  createDemoStore,
  DEMO_FAMILY_ID,
  DEMO_PROFILES,
  type ActiveProfile,
} from '@/demo/demo-family';
import { AccessibilityPanel } from './AccessibilityPanel';
import { AlertsView } from './AlertsView';
import { AuthScreen } from './AuthScreen';
import { AutonominhosLogo } from './AutonominhosLogo';
import { ChildDay } from './ChildDay';
import { FamilyManagementView } from './FamilyManagementView';
import { GuardianDashboard } from './GuardianDashboard';
import { RewardsView } from './RewardsView';
import { RoutineView } from './RoutineView';
import { SchoolAgendaView } from './SchoolAgendaView';
import { Drawer } from './ui/Dialog';
import { Icon, type IconName } from './ui/Icon';

interface Session {
  profile: ActiveProfile;
  preferences: AccessibilityPreferences;
}

const NAV_ITEM =
  'flex min-h-12 w-full items-center gap-3 rounded-[12px] px-3 text-left font-semibold leading-5';

type Section = 'dashboard' | 'alerts' | 'routine' | 'school' | 'rewards' | 'family';

const GUARDIAN_SECTIONS: readonly { id: Section; label: string; icon: IconName }[] = [
  { id: 'dashboard', label: 'Painel da família', icon: 'calendar' },
  { id: 'alerts', label: 'Alertas', icon: 'bell' },
  { id: 'routine', label: 'Tarefas e rotina', icon: 'routine' },
  { id: 'school', label: 'Agenda escolar', icon: 'school' },
  { id: 'rewards', label: 'Loja e evolução', icon: 'gift' },
  { id: 'family', label: 'Família e filhos', icon: 'family' },
];

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

function buildGuardianProfile(account: AuthAccount): ActiveProfile {
  if (account.uid === 'ana-uid' && account.familyId === DEMO_FAMILY_ID) {
    return { ...DEMO_PROFILES[0], familyId: DEMO_FAMILY_ID };
  }
  return {
    id: account.uid,
    uid: account.uid,
    name: account.displayName,
    label: `${account.displayName} (responsável)`,
    childId: null,
    ...(account.familyId ? { familyId: account.familyId } : {}),
  };
}

export function AppShell({ startLoggedOut = false }: { startLoggedOut?: boolean }) {
  const authDirectoryRef = useRef<InMemoryAuthDirectory | null>(null);
  if (!authDirectoryRef.current) {
    authDirectoryRef.current = new InMemoryAuthDirectory(true);
  }
  const authDirectory = authDirectoryRef.current;

  const [store, setStore] = useState<InMemoryStore | null>(null);
  const [currentAccount, setCurrentAccount] = useState<AuthAccount | null>(() =>
    startLoggedOut ? null : authDirectory.getDemoAccount(),
  );
  const [session, setSession] = useState<Session>(() => ({
    profile: startLoggedOut
      ? { ...DEMO_PROFILES[0], familyId: DEMO_FAMILY_ID }
      : { ...DEMO_PROFILES[0], familyId: DEMO_FAMILY_ID },
    preferences: DEFAULT_ACCESSIBILITY_PREFERENCES,
  }));
  const [activeSection, setActiveSection] = useState<Section>('dashboard');
  const [familyName, setFamilyName] = useState('Família Silva');
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [familyChildren, setFamilyChildren] = useState<ChildProfile[]>([]);
  const [familyInvites, setFamilyInvites] = useState<FamilyInvite[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);

  // Guardians have no preferences in the domain model, so theirs only live in this session.
  const guardianPrefs = useRef(DEFAULT_ACCESSIBILITY_PREFERENCES);
  const latestRequest = useRef<string>(session.profile.id);

  useEffect(() => {
    let cancelled = false;
    void createDemoStore().then((next) => {
      if (!cancelled) setStore(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshFamily = useCallback(async (targetStore: InMemoryStore, familyId: string) => {
    const [fam, members, children, invites] = await Promise.all([
      targetStore.families.getFamily(familyId),
      targetStore.families.listMembers(familyId),
      targetStore.families.listChildren(familyId),
      targetStore.families.listInvites(familyId),
    ]);
    if (fam) setFamilyName(fam.name);
    setFamilyMembers(members);
    setFamilyChildren(children);
    setFamilyInvites(invites);
  }, []);

  const activeFamilyId = currentAccount?.familyId ?? null;

  useEffect(() => {
    if (!store || !activeFamilyId) return;
    let cancelled = false;
    void Promise.all([
      store.families.getFamily(activeFamilyId),
      store.families.listMembers(activeFamilyId),
      store.families.listChildren(activeFamilyId),
      store.families.listInvites(activeFamilyId),
    ]).then(([fam, members, children, invites]) => {
      if (cancelled) return;
      if (fam) setFamilyName(fam.name);
      setFamilyMembers(members);
      setFamilyChildren(children);
      setFamilyInvites(invites);
    });
    return () => {
      cancelled = true;
    };
  }, [store, activeFamilyId]);

  const handleAuthenticated = (account: AuthAccount) => {
    setCurrentAccount(account);
    if (account.familyId) {
      const nextProfile = buildGuardianProfile(account);
      latestRequest.current = nextProfile.id;
      setSession({ profile: nextProfile, preferences: guardianPrefs.current });
      setActiveSection('dashboard');
    }
  };

  const handleSignOut = () => {
    setCurrentAccount(null);
    setFamilyMembers([]);
    setFamilyChildren([]);
    setFamilyInvites([]);
    setActiveSection('dashboard');
    setPanelOpen(false);
  };

  const availableProfiles: ActiveProfile[] = activeFamilyId
    ? [
        ...familyMembers
          .filter((member) => member.role === 'GUARDIAN')
          .map((member) =>
            member.uid === 'ana-uid' && activeFamilyId === DEMO_FAMILY_ID
              ? { ...DEMO_PROFILES[0], familyId: activeFamilyId }
              : {
                  id: member.uid,
                  uid: member.uid,
                  name: member.displayName,
                  label: `${member.displayName} (responsável)`,
                  childId: null,
                  familyId: activeFamilyId,
                },
          ),
        ...familyChildren.map((child) => ({
          id: child.id,
          uid: child.authUid ?? `${child.id}-uid`,
          name: firstName(child.name),
          label: `${firstName(child.name)}, ${child.age} anos`,
          childId: child.id,
          familyId: activeFamilyId,
        })),
      ]
    : [...DEMO_PROFILES];

  const selectProfile = async (profileId: string) => {
    const profile: ActiveProfile | undefined =
      availableProfiles.find((item) => item.id === profileId) ??
      DEMO_PROFILES.find((item) => item.id === profileId);
    if (!store || !profile) return;
    const targetFamilyId = profile.familyId ?? activeFamilyId ?? DEMO_FAMILY_ID;
    latestRequest.current = profile.id;

    const child = profile.childId
      ? await store.families.getChild(targetFamilyId, profile.childId)
      : null;
    if (latestRequest.current !== profile.id) return;
    setSession({
      profile: { ...profile, familyId: targetFamilyId },
      preferences: child?.accessibilityPrefs ?? guardianPrefs.current,
    });
  };

  const { profile } = session;
  const isGuardian = profile.childId === null;
  const savePreferences = useCallback(
    (patch: Partial<AccessibilityPreferences>) => {
      if (!profile.childId) {
        guardianPrefs.current = { ...guardianPrefs.current, ...patch };
      } else if (store) {
        const targetFamilyId = profile.familyId ?? DEMO_FAMILY_ID;
        void updateChildAccessibilityPrefs(store, {
          familyId: targetFamilyId,
          actorUid: profile.uid,
          childId: profile.childId,
          prefs: patch,
          nowIso: new Date().toISOString(),
        }).then(() => refreshFamily(store, targetFamilyId));
      }
    },
    [store, profile, refreshFamily],
  );

  if (!currentAccount || !currentAccount.familyId) {
    return (
      <AccessibilityProvider profileKey="auth" initialPreferences={guardianPrefs.current}>
        <main className="min-h-screen">
          {!store ? (
            <p role="status" className="p-8 text-center text-ink-muted">
              Carregando ambiente…
            </p>
          ) : (
            <AuthScreen
              store={store}
              authDirectory={authDirectory}
              account={currentAccount}
              onAuthenticated={handleAuthenticated}
              onSignOut={handleSignOut}
            />
          )}
        </main>
      </AccessibilityProvider>
    );
  }

  const selectOptions = availableProfiles.length > 0 ? availableProfiles : [...DEMO_PROFILES];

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
              {(isGuardian
                ? GUARDIAN_SECTIONS
                : ([{ id: 'dashboard', label: 'Meu dia', icon: 'morning' }] as const)
              ).map((item) => {
                const current = isGuardian ? activeSection === item.id : true;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={current ? 'page' : undefined}
                      onClick={() => setActiveSection(item.id)}
                      className={`${NAV_ITEM} ${
                        current
                          ? 'bg-primary-soft text-primary-ink'
                          : 'text-ink hover:bg-surface-muted'
                      }`}
                    >
                      <Icon name={item.icon} />
                      {item.label}
                    </button>
                  </li>
                );
              })}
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

          <div className="flex flex-col gap-3 px-2 lg:mt-auto">
            <label className="flex flex-col gap-2 text-sm font-semibold text-ink">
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
                {selectOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handleSignOut}
              className={`${NAV_ITEM} text-ink-muted hover:bg-surface-muted hover:text-ink`}
            >
              <Icon name="logout" className="h-[1.25em] w-[1.25em]" />
              Sair da conta
            </button>
          </div>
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
          ) : isGuardian && activeSection === 'family' ? (
            <FamilyManagementView
              store={store}
              familyId={currentAccount.familyId}
              familyName={familyName}
              actorUid={profile.uid}
              members={familyMembers}
              childrenProfiles={familyChildren}
              invites={familyInvites}
              onFamilyUpdated={() => refreshFamily(store, currentAccount.familyId!)}
            />
          ) : isGuardian && activeSection === 'routine' ? (
            <RoutineView
              key={profile.id}
              store={store}
              familyId={currentAccount.familyId}
              actorUid={profile.uid}
              childrenProfiles={familyChildren}
            />
          ) : isGuardian && activeSection === 'school' ? (
            <SchoolAgendaView
              key={profile.id}
              store={store}
              familyId={currentAccount.familyId}
              actorUid={profile.uid}
              childrenProfiles={familyChildren}
            />
          ) : isGuardian && activeSection === 'alerts' ? (
            <AlertsView
              key={profile.id}
              store={store}
              familyId={currentAccount.familyId}
              actorUid={profile.uid}
              childrenProfiles={familyChildren}
              members={familyMembers}
              onOpenQueue={() => setActiveSection('dashboard')}
            />
          ) : isGuardian && activeSection === 'rewards' ? (
            <RewardsView
              key={profile.id}
              store={store}
              familyId={currentAccount.familyId}
              actorUid={profile.uid}
              childrenProfiles={familyChildren}
              members={familyMembers}
            />
          ) : isGuardian ? (
            <GuardianDashboard
              key={profile.id}
              store={store}
              familyId={currentAccount.familyId}
              profile={profile}
              childrenProfiles={familyChildren}
              members={familyMembers}
            />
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
