import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { terminate } from 'firebase/firestore';
import {
  acceptGuardianInvite,
  createFamily,
  inviteGuardian,
  materializeDailyTasks,
  upsertChildProfile,
  upsertReward,
  upsertSchoolEvent,
  upsertTaskTemplate,
} from '@parenting-tools/application';
import { createFirebaseClients } from './client.js';
import { FirestoreTransactionRunner } from './repositories/firestore-unit-of-work.js';

const SEED_CREATED_AT = '2026-12-08T08:00:00.000Z';

async function ensureUser(
  auth: ReturnType<typeof createFirebaseClients>['auth'],
  email: string,
  password: string,
): Promise<string> {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return cred.user.uid;
  } catch {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user.uid;
  }
}

export async function runSeed(): Promise<void> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? 'demo-parenting-tools';
  const clients = createFirebaseClients(
    {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? 'demo-api-key',
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      appId: '1:000000000000:web:demo',
      useEmulator: true,
      firestoreEmulatorHost: process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080',
      authEmulatorHost: process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099',
    },
    'seed-app',
  );

  try {
    const nowIso = new Date().toISOString();
    const todayStr = nowIso.slice(0, 10);

    const anaUid = await ensureUser(clients.auth, 'ana@silva.dev', 'Demo1234!');
    const brunoUid = await ensureUser(clients.auth, 'bruno@silva.dev', 'Demo1234!');
    const lucasUid = await ensureUser(clients.auth, 'lucas@silva.dev', 'Demo1234!');
    const marinaUid = await ensureUser(clients.auth, 'marina@silva.dev', 'Demo1234!');

    await signInWithEmailAndPassword(clients.auth, 'ana@silva.dev', 'Demo1234!');
    const tx = new FirestoreTransactionRunner(clients.db);

    const familyId = 'familia-silva';
    let existingFamily = null;
    try {
      existingFamily = await tx.direct.families.getFamily(familyId);
    } catch {
      existingFamily = null;
    }

    if (!existingFamily) {
      await createFamily(tx, {
        familyId,
        familyName: 'Família Silva',
        ownerUid: anaUid,
        ownerName: 'Ana Silva',
        ownerEmail: 'ana@silva.dev',
        nowIso: SEED_CREATED_AT,
      });

      await inviteGuardian(tx, {
        familyId,
        actorUid: anaUid,
        inviteId: 'invite-bruno',
        code: 'SILVA2026',
        expiresAt: '2027-12-31T23:59:59.000Z',
        nowIso: SEED_CREATED_AT,
      });

      await signInWithEmailAndPassword(clients.auth, 'bruno@silva.dev', 'Demo1234!');
      await acceptGuardianInvite(tx, {
        familyId,
        code: 'SILVA2026',
        uid: brunoUid,
        displayName: 'Bruno Silva',
        email: 'bruno@silva.dev',
        nowIso: SEED_CREATED_AT,
      });

      await signInWithEmailAndPassword(clients.auth, 'ana@silva.dev', 'Demo1234!');
    }

    await upsertChildProfile(tx, {
      familyId,
      actorUid: anaUid,
      childId: 'lucas',
      authUid: lucasUid,
      name: 'Lucas Silva',
      age: 7,
      avatarIcon: 'dino',
      pinHash: '1234',
      accessibilityPrefs: {
        fontScale: 1.3,
        theme: 'light',
        highContrast: false,
        dyslexiaFont: true,
        simpleMode: true,
        reducedMotion: false,
        soundEnabled: true,
      },
      nowIso,
    });

    await upsertChildProfile(tx, {
      familyId,
      actorUid: anaUid,
      childId: 'marina',
      authUid: marinaUid,
      name: 'Marina Silva',
      age: 13,
      avatarIcon: 'planet',
      pinHash: '5678',
      accessibilityPrefs: {
        fontScale: 1,
        theme: 'light',
        highContrast: false,
        dyslexiaFont: false,
        simpleMode: false,
        reducedMotion: false,
        soundEnabled: true,
      },
      nowIso,
    });

    await upsertTaskTemplate(tx, anaUid, {
      id: 'tpl-lucas-escovar',
      familyId,
      childId: 'lucas',
      title: 'Escovar os dentes e guardar a toalha',
      icon: 'toothbrush',
      skillCategory: 'SELF_CARE',
      steps: [
        { id: 's1', title: 'Colocar pasta na escova', order: 0 },
        { id: 's2', title: 'Escovar por 2 minutos', order: 1 },
        { id: 's3', title: 'Pendurar a toalha', order: 2 },
      ],
      recurrence: { frequency: 'DAILY', startDate: todayStr },
      period: 'MORNING',
      scheduledTime: '07:30',
      timerMinutes: 5,
      confirmationLevel: 'AUTO',
      points: 10,
      choiceMode: 'NONE',
      active: true,
      createdBy: anaUid,
      createdAt: SEED_CREATED_AT,
      updatedAt: nowIso,
    });

    await upsertTaskTemplate(tx, anaUid, {
      id: 'tpl-marina-mochila',
      familyId,
      childId: 'marina',
      title: 'Organizar mochila para a escola',
      icon: 'backpack',
      skillCategory: 'ORGANIZATION',
      steps: [
        { id: 's1', title: 'Conferir cadernos da grade', order: 0 },
        { id: 's2', title: 'Guardar estojo e garrafa', order: 1 },
      ],
      recurrence: { frequency: 'DAILY', startDate: todayStr },
      period: 'NIGHT',
      scheduledTime: '19:00',
      timerMinutes: 10,
      confirmationLevel: 'GUARDIAN_REQUIRED',
      points: 25,
      choiceMode: 'NONE',
      active: true,
      createdBy: anaUid,
      createdAt: SEED_CREATED_AT,
      updatedAt: nowIso,
    });

    const choiceBase = {
      familyId,
      childId: 'lucas',
      icon: 'sparkles',
      skillCategory: 'COEXISTENCE' as const,
      steps: [],
      recurrence: { frequency: 'DAILY' as const, startDate: todayStr },
      period: 'AFTERNOON' as const,
      confirmationLevel: 'GUARDIAN_REQUIRED' as const,
      points: 20,
      choiceMode: 'PICK_ONE_OF_THREE' as const,
      choiceGroupId: 'missao-tarde',
      active: true,
      createdBy: anaUid,
      createdAt: SEED_CREATED_AT,
      updatedAt: nowIso,
    };

    await upsertTaskTemplate(tx, anaUid, {
      ...choiceBase,
      id: 'tpl-lucas-opt-1',
      title: 'Regar as plantas da varanda',
    });
    await upsertTaskTemplate(tx, anaUid, {
      ...choiceBase,
      id: 'tpl-lucas-opt-2',
      title: 'Guardar os brinquedos da sala',
    });
    await upsertTaskTemplate(tx, anaUid, {
      ...choiceBase,
      id: 'tpl-lucas-opt-3',
      title: 'Ajudar a colocar os guardanapos na mesa',
    });

    await materializeDailyTasks(tx, { familyId, childId: 'lucas', dateStr: todayStr, nowIso });
    await materializeDailyTasks(tx, { familyId, childId: 'marina', dateStr: todayStr, nowIso });

    await upsertSchoolEvent(tx, anaUid, {
      id: 'evt-marina-ciencias',
      familyId,
      childId: 'marina',
      title: 'Trabalho de Ciências — Ecossistemas',
      description: 'Entregar cartaz e apresentação em dupla.',
      type: 'ASSIGNMENT',
      date: todayStr,
      time: '08:00',
      subject: 'Ciências',
      createdBy: anaUid,
      createdAt: SEED_CREATED_AT,
      updatedAt: nowIso,
    });

    await upsertReward(tx, anaUid, {
      id: 'rew-filme',
      familyId,
      title: 'Escolher o filme de sexta em família',
      description: 'Vale pipoca e sessão cinema na sala.',
      icon: 'film',
      costPoints: 40,
      active: true,
      createdBy: anaUid,
      createdAt: SEED_CREATED_AT,
      updatedAt: nowIso,
    });

    await upsertReward(tx, anaUid, {
      id: 'rew-parque',
      familyId,
      title: 'Passeio de bicicleta no parque',
      icon: 'bike',
      costPoints: 60,
      active: true,
      createdBy: anaUid,
      createdAt: SEED_CREATED_AT,
      updatedAt: nowIso,
    });

    console.log(`Seed completed for family "${familyId}" on project "${projectId}".`);
  } finally {
    await terminate(clients.db);
    await deleteApp(clients.app);
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('seed.ts')) {
  runSeed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
