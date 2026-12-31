import {
  completeTask,
  confirmTask,
  createFamily,
  materializeDailyTasks,
  requestRedemption,
  requestTaskHelp,
  startOrResumeTask,
  upsertChildProfile,
  upsertReward,
  upsertSchoolEvent,
  upsertTaskTemplate,
} from '@parenting-tools/application';
import { FAMILIA_SILVA_PERSONAS } from '@parenting-tools/design-tokens';
import {
  InMemoryStore,
  type ConfirmationLevel,
  type DayPeriod,
  type SchoolEventType,
  type SkillCategory,
  type TaskTemplate,
} from '@parenting-tools/domain';

export const DEMO_FAMILY_ID = 'fam-silva';

export const DEMO_PROFILES = [
  { id: 'ana', uid: 'ana-uid', name: 'Ana', label: 'Ana (responsável)', childId: null },
  { id: 'lucas', uid: 'lucas-uid', name: 'Lucas', label: 'Lucas, 7 anos', childId: 'lucas' },
  { id: 'marina', uid: 'marina-uid', name: 'Marina', label: 'Marina, 13 anos', childId: 'marina' },
] as const;

export type DemoProfile = (typeof DEMO_PROFILES)[number];

export interface ActiveProfile {
  id: string;
  uid: string;
  name: string;
  label: string;
  childId: string | null;
  familyId?: string;
}

export function profileNameByUid(uid: string): string {
  return DEMO_PROFILES.find((profile) => profile.uid === uid)?.name ?? 'Alguém da família';
}

export function childName(childId: string): string {
  return DEMO_PROFILES.find((profile) => profile.childId === childId)?.name ?? childId;
}

/** YYYY-MM-DD in the user's time zone. */
export function toLocalDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

const DEMO_TASKS: readonly {
  childId: string;
  id: string;
  title: string;
  icon: string;
  period: DayPeriod;
  category: SkillCategory;
  confirmation: ConfirmationLevel;
  points: number;
}[] = [
  {
    childId: 'lucas',
    id: 'cama',
    title: 'Arrumar a cama',
    icon: 'bed',
    period: 'MORNING',
    category: 'ORGANIZATION',
    confirmation: 'AUTO',
    points: 10,
  },
  {
    childId: 'lucas',
    id: 'dentes',
    title: 'Escovar os dentes',
    icon: 'smile',
    period: 'MORNING',
    category: 'SELF_CARE',
    confirmation: 'AUTO',
    points: 5,
  },
  {
    childId: 'lucas',
    id: 'brinquedos',
    title: 'Guardar os brinquedos',
    icon: 'blocks',
    period: 'NIGHT',
    category: 'COEXISTENCE',
    confirmation: 'GUARDIAN_REQUIRED',
    points: 10,
  },
  {
    childId: 'marina',
    id: 'licao',
    title: 'Fazer a lição de matemática',
    icon: 'book',
    period: 'AFTERNOON',
    category: 'STUDIES',
    confirmation: 'GUARDIAN_REQUIRED',
    points: 20,
  },
  {
    childId: 'marina',
    id: 'mochila',
    title: 'Preparar a mochila',
    icon: 'backpack',
    period: 'NIGHT',
    category: 'ORGANIZATION',
    confirmation: 'AUTO',
    points: 10,
  },
];

const DEMO_SCHOOL_EVENTS: readonly {
  id: string;
  childId: string;
  title: string;
  type: SchoolEventType;
  inDays: number;
}[] = [
  { id: 'prova-mat', childId: 'marina', title: 'Prova de matemática', type: 'EXAM', inDays: 2 },
  {
    id: 'ciencias',
    childId: 'marina',
    title: 'Entrega: projeto de ciências',
    type: 'ASSIGNMENT',
    inDays: 3,
  },
  { id: 'feira', childId: 'lucas', title: 'Feira cultural da escola', type: 'EVENT', inDays: 4 },
];

const DEMO_HISTORY_DAYS = 4;

const DEMO_REWARDS = [
  { id: 'jantar', title: 'Escolher o jantar', icon: 'utensils', costPoints: 30 },
  { id: 'cinema', title: 'Noite de cinema em casa', icon: 'star', costPoints: 60 },
  { id: 'parque', title: 'Passeio no parque com o cachorro', icon: 'paw', costPoints: 90 },
] as const;

/** Past days already done and approved, so the history, ledger and skills start with content. */
async function seedHistory(store: InMemoryStore, familyId: string, now: Date): Promise<void> {
  for (let daysAgo = DEMO_HISTORY_DAYS; daysAgo >= 1; daysAgo -= 1) {
    const date = addDays(now, -daysAgo);
    const nowIso = date.toISOString();
    for (const childId of ['lucas', 'marina']) {
      const instances = await materializeDailyTasks(store, {
        familyId,
        childId,
        dateStr: toLocalDate(date),
        nowIso,
      });
      for (const instance of instances) {
        const child = { familyId, actorUid: `${childId}-uid`, instanceId: instance.id, nowIso };
        await startOrResumeTask(store, child);
        await completeTask(store, child);
        if (instance.confirmationLevel === 'GUARDIAN_REQUIRED') {
          await confirmTask(store, { ...child, actorUid: 'ana-uid' });
        }
      }
    }
  }
}

/** Família Silva on the in-memory repositories. Everything is lost on page reload. */
export async function createDemoStore(now = new Date()): Promise<InMemoryStore> {
  const store = new InMemoryStore();
  const nowIso = now.toISOString();
  const today = toLocalDate(now);
  const familyId = DEMO_FAMILY_ID;

  await createFamily(store, {
    familyId,
    familyName: 'Família Silva',
    ownerUid: 'ana-uid',
    ownerName: 'Ana Silva',
    ownerEmail: 'ana@silva.dev',
    nowIso,
  });

  for (const persona of FAMILIA_SILVA_PERSONAS) {
    if (persona.role !== 'CHILD') continue;
    await upsertChildProfile(store, {
      familyId,
      actorUid: 'ana-uid',
      childId: persona.id,
      authUid: `${persona.id}-uid`,
      name: persona.name,
      age: persona.age ?? 10,
      avatarIcon: 'sprout',
      pinHash: 'demo-only',
      accessibilityPrefs: persona.accessibilityPrefs,
      nowIso,
    });
  }

  for (const task of DEMO_TASKS) {
    const template: TaskTemplate = {
      id: task.id,
      familyId,
      childId: task.childId,
      title: task.title,
      icon: task.icon,
      skillCategory: task.category,
      steps: [],
      recurrence: { frequency: 'DAILY', startDate: toLocalDate(addDays(now, -DEMO_HISTORY_DAYS)) },
      period: task.period,
      confirmationLevel: task.confirmation,
      points: task.points,
      choiceMode: 'NONE',
      active: true,
      createdBy: 'ana-uid',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await upsertTaskTemplate(store, 'ana-uid', template);
  }

  for (const event of DEMO_SCHOOL_EVENTS) {
    await upsertSchoolEvent(store, 'ana-uid', {
      id: event.id,
      familyId,
      childId: event.childId,
      title: event.title,
      type: event.type,
      date: toLocalDate(addDays(now, event.inDays)),
      createdBy: 'ana-uid',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  await seedHistory(store, familyId, now);
  for (const reward of DEMO_REWARDS) {
    await upsertReward(store, 'ana-uid', {
      ...reward,
      familyId,
      active: true,
      createdBy: 'ana-uid',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }
  await requestRedemption(store, {
    familyId,
    actorUid: 'marina-uid',
    childId: 'marina',
    rewardId: 'cinema',
    redemptionId: 'demo-redemption',
    idempotencyKey: 'demo-redemption',
    nowIso,
  });

  const instanceIds = new Map<string, string>();
  for (const childId of ['lucas', 'marina']) {
    const instances = await materializeDailyTasks(store, {
      familyId,
      childId,
      dateStr: today,
      nowIso,
    });
    for (const instance of instances) instanceIds.set(instance.templateId, instance.id);
  }

  // A few tasks start in other states so the status badges and the queue have content.
  const act = (uid: string, templateId: string) => ({
    familyId,
    actorUid: uid,
    instanceId: instanceIds.get(templateId) ?? '',
    nowIso,
  });
  await startOrResumeTask(store, act('lucas-uid', 'cama'));
  await completeTask(store, act('lucas-uid', 'cama'));
  await startOrResumeTask(store, act('marina-uid', 'licao'));
  await completeTask(store, act('marina-uid', 'licao'));
  await startOrResumeTask(store, act('marina-uid', 'mochila'));
  await requestTaskHelp(store, { ...act('marina-uid', 'mochila'), tag: 'NEED_MATERIAL' });

  return store;
}
