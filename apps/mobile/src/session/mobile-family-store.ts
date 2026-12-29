import {
  acceptGuardianInvite,
  completeTask,
  createFamily,
  inviteGuardian,
  materializeDailyTasks,
  requestTaskHelp,
  startOrResumeTask,
  upsertChildProfile,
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
} from '@parenting-tools/domain';

export const MOBILE_DEMO_FAMILY_ID = 'familia-silva';
export const MOBILE_DEMO_GUARDIAN_PIN = '1234';

export interface MobileGuardianCredential {
  uid: string;
  email: string;
  password: string;
  displayName: string;
  familyId: string;
}

export const MOBILE_GUARDIAN_CREDENTIALS: readonly MobileGuardianCredential[] = [
  {
    uid: 'ana-uid',
    email: 'ana@silva.dev',
    password: 'Demo1234!',
    displayName: 'Ana Silva',
    familyId: MOBILE_DEMO_FAMILY_ID,
  },
  {
    uid: 'bruno-uid',
    email: 'bruno@silva.dev',
    password: 'Demo1234!',
    displayName: 'Bruno Silva',
    familyId: MOBILE_DEMO_FAMILY_ID,
  },
];

export function authenticateMobileGuardian(
  rawEmail: string,
  password: string,
): { ok: true; guardian: MobileGuardianCredential } | { ok: false; error: string } {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Informe um e-mail válido do responsável.' };
  }
  const match = MOBILE_GUARDIAN_CREDENTIALS.find(
    (item) => item.email.toLowerCase() === email && item.password === password,
  );
  if (!match) {
    return { ok: false, error: 'E-mail ou senha incorretos. Use ana@silva.dev / Demo1234!.' };
  }
  return { ok: true, guardian: match };
}

export function verifyGuardianPin(
  enteredPin: string,
  expectedPin: string,
): { ok: true } | { ok: false; error: string } {
  const cleaned = enteredPin.trim();
  if (!/^\d{4,6}$/.test(cleaned)) {
    return { ok: false, error: 'Digite o PIN de 4 números do responsável.' };
  }
  if (cleaned !== expectedPin.trim()) {
    return { ok: false, error: 'PIN incorreto. Tente novamente com cuidado.' };
  }
  return { ok: true };
}

export function toMobileDateStr(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

const MOBILE_SEED_TASKS: readonly {
  id: string;
  childId: string;
  title: string;
  icon: string;
  period: DayPeriod;
  scheduledTime: string;
  category: SkillCategory;
  confirmation: ConfirmationLevel;
  points: number;
  timerMinutes?: number;
  steps?: readonly { id: string; title: string; order: number }[];
}[] = [
  {
    id: 'lucas-escovar',
    childId: 'lucas',
    title: 'Escovar os dentes',
    icon: 'toothbrush',
    period: 'MORNING',
    scheduledTime: '07:30',
    category: 'SELF_CARE',
    confirmation: 'AUTO',
    points: 10,
    timerMinutes: 5,
    steps: [
      { id: 'pegar-escova', title: 'Pegar escova e creme', order: 1 },
      { id: 'escovar-dentes', title: 'Escovar todos os dentes', order: 2 },
      { id: 'enxaguar', title: 'Enxaguar e guardar', order: 3 },
    ],
  },
  {
    id: 'lucas-plantas',
    childId: 'lucas',
    title: 'Regar as plantas da varanda',
    icon: 'sprout',
    period: 'AFTERNOON',
    scheduledTime: '15:00',
    category: 'COEXISTENCE',
    confirmation: 'GUARDIAN_REQUIRED',
    points: 20,
    timerMinutes: 10,
    steps: [
      { id: 'buscar-regador', title: 'Buscar o regador', order: 1 },
      { id: 'regar', title: 'Regar as plantas', order: 2 },
      { id: 'guardar', title: 'Guardar o regador', order: 3 },
    ],
  },
  {
    id: 'lucas-brinquedos',
    childId: 'lucas',
    title: 'Guardar os brinquedos',
    icon: 'blocks',
    period: 'NIGHT',
    scheduledTime: '19:30',
    category: 'ORGANIZATION',
    confirmation: 'GUARDIAN_REQUIRED',
    points: 15,
    timerMinutes: 10,
    steps: [
      { id: 'juntar-brinquedos', title: 'Juntar os brinquedos', order: 1 },
      { id: 'separar-caixas', title: 'Separar por caixa', order: 2 },
      { id: 'guardar', title: 'Colocar tudo no lugar', order: 3 },
    ],
  },
  {
    id: 'marina-cama',
    childId: 'marina',
    title: 'Arrumar o quarto',
    icon: 'bed',
    period: 'MORNING',
    scheduledTime: '08:00',
    category: 'ORGANIZATION',
    confirmation: 'AUTO',
    points: 10,
    steps: [
      { id: 'roupa-cama', title: 'Esticar a roupa da cama', order: 1 },
      { id: 'travesseiro', title: 'Ajustar travesseiro', order: 2 },
      { id: 'itens-cama', title: 'Deixar os itens no lugar', order: 3 },
    ],
  },
  {
    id: 'marina-matematica',
    childId: 'marina',
    title: 'Fazer a lição de matemática',
    icon: 'book',
    period: 'AFTERNOON',
    scheduledTime: '14:30',
    category: 'STUDIES',
    confirmation: 'GUARDIAN_REQUIRED',
    points: 25,
    timerMinutes: 30,
    steps: [
      { id: 'abrir-caderno', title: 'Abrir caderno e livro', order: 1 },
      { id: 'fazer-exercicios', title: 'Fazer os exercícios', order: 2 },
      { id: 'conferir', title: 'Conferir as respostas', order: 3 },
    ],
  },
  {
    id: 'marina-mochila',
    childId: 'marina',
    title: 'Organizar mochila para a escola',
    icon: 'backpack',
    period: 'NIGHT',
    scheduledTime: '19:00',
    category: 'ORGANIZATION',
    confirmation: 'GUARDIAN_REQUIRED',
    points: 20,
    timerMinutes: 10,
    steps: [
      { id: 'tirar-cadeira', title: 'Verificar o que precisa na mochila', order: 1 },
      { id: 'separar-materiais', title: 'Separar caderno e materiais', order: 2 },
      { id: 'fechar-mochila', title: 'Organizar e fechar a mochila', order: 3 },
    ],
  },
];

const MOBILE_SEED_EVENTS: readonly {
  id: string;
  childId: string;
  title: string;
  type: SchoolEventType;
  inDays: number;
  time?: string;
}[] = [
  {
    id: 'evt-lucas-feira',
    childId: 'lucas',
    title: 'Trazer folha para a feira cultural',
    type: 'EVENT',
    inDays: 0,
    time: '08:00',
  },
  {
    id: 'evt-marina-ciencias',
    childId: 'marina',
    title: 'Entrega: trabalho de Ciências',
    type: 'ASSIGNMENT',
    inDays: 0,
    time: '13:30',
  },
  {
    id: 'evt-marina-prova',
    childId: 'marina',
    title: 'Prova de Matemática',
    type: 'EXAM',
    inDays: 2,
    time: '09:00',
  },
];

export async function createMobileDemoStore(now = new Date()): Promise<InMemoryStore> {
  const store = new InMemoryStore();
  const nowIso = now.toISOString();
  const todayStr = toMobileDateStr(now);
  const familyId = MOBILE_DEMO_FAMILY_ID;

  await createFamily(store, {
    familyId,
    familyName: 'Família Silva',
    ownerUid: 'ana-uid',
    ownerName: 'Ana Silva',
    ownerEmail: 'ana@silva.dev',
    nowIso,
  });

  await inviteGuardian(store, {
    familyId,
    actorUid: 'ana-uid',
    inviteId: 'inv-bruno',
    code: 'SILVA2026',
    expiresAt: '2027-12-31T23:59:59.000Z',
    nowIso,
  });

  await acceptGuardianInvite(store, {
    familyId,
    code: 'SILVA2026',
    uid: 'bruno-uid',
    displayName: 'Bruno Silva',
    email: 'bruno@silva.dev',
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
      avatarIcon: persona.id === 'lucas' ? 'sprout' : 'star',
      pinHash: persona.pin ?? '1234',
      accessibilityPrefs: persona.accessibilityPrefs,
      nowIso,
    });
  }

  for (const task of MOBILE_SEED_TASKS) {
    await upsertTaskTemplate(store, 'ana-uid', {
      id: task.id,
      familyId,
      childId: task.childId,
      title: task.title,
      icon: task.icon,
      skillCategory: task.category,
      steps: (task.steps ?? []).map((step) => ({ ...step, completed: false })),
      recurrence: { frequency: 'DAILY', startDate: todayStr },
      period: task.period,
      scheduledTime: task.scheduledTime,
      ...(task.timerMinutes ? { timerMinutes: task.timerMinutes } : {}),
      confirmationLevel: task.confirmation,
      points: task.points,
      choiceMode: 'NONE',
      active: true,
      createdBy: 'ana-uid',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  for (const event of MOBILE_SEED_EVENTS) {
    await upsertSchoolEvent(store, 'ana-uid', {
      id: event.id,
      familyId,
      childId: event.childId,
      title: event.title,
      type: event.type,
      date: toMobileDateStr(addDays(now, event.inDays)),
      ...(event.time ? { time: event.time } : {}),
      createdBy: 'ana-uid',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  for (const childId of ['lucas', 'marina']) {
    await materializeDailyTasks(store, { familyId, childId, dateStr: todayStr, nowIso });
  }

  // Seed initial states for realistic guardian alerts & queue demo
  await startOrResumeTask(store, {
    familyId,
    actorUid: 'marina-uid',
    instanceId: `marina-matematica_${todayStr}`,
    nowIso,
  });
  await completeTask(store, {
    familyId,
    actorUid: 'marina-uid',
    instanceId: `marina-matematica_${todayStr}`,
    nowIso,
  });
  await startOrResumeTask(store, {
    familyId,
    actorUid: 'lucas-uid',
    instanceId: `lucas-plantas_${todayStr}`,
    nowIso,
  });
  await requestTaskHelp(store, {
    familyId,
    actorUid: 'lucas-uid',
    instanceId: `lucas-plantas_${todayStr}`,
    tag: 'NEED_MATERIAL',
    message: 'Onde está o regador?',
    nowIso,
  });

  return store;
}
