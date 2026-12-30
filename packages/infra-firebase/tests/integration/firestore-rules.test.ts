import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc, type Firestore } from 'firebase/firestore';
import {
  acceptGuardianInvite,
  chooseTaskOption,
  completeTask,
  confirmTask,
  createFamily,
  getChildProgressSummary,
  inviteGuardian,
  resolveRedemption,
  requestTaskRevision,
  listRewards,
  listOpenRedemptions,
  getGuardianBoard,
  listSchoolEvents,
  listTaskTemplates,
  materializeDailyTasks,
  pauseTask,
  reorderShiftTasks,
  requestRedemption,
  requestTaskHelp,
  retireTaskTemplates,
  revertCompletedTask,
  saveTaskActivity,
  deleteSchoolEvent,
  startOrResumeTask,
  toggleTaskStep,
  upsertChildProfile,
  upsertReward,
  upsertSchoolEvent,
  upsertTaskTemplate,
} from '@parenting-tools/application';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  type SchoolEvent,
  type TaskTemplate,
} from '@parenting-tools/domain';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { FirestoreTransactionRunner } from '../../src/index.js';

const PROJECT_ID = 'demo-parenting-tools';
let testEnv: RulesTestEnvironment;

function loadRules(): string {
  return readFileSync(resolve(process.cwd(), '../../firestore.rules'), 'utf8');
}

describe('Firestore Security Rules & Emulator Integration', () => {
  beforeAll(async () => {
    const hostPort = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080';
    const [host = '127.0.0.1', portStr = '8080'] = hostPort.split(':');
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        host,
        port: Number(portStr),
        rules: loadRules(),
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      // Family A
      await setDoc(doc(db, 'families', 'fam-a'), {
        id: 'fam-a',
        name: 'Família Silva',
        createdBy: 'ana-uid',
        createdAt: '2026-12-08T08:00:00.000Z',
        updatedAt: '2026-12-08T08:00:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'members', 'ana-uid'), {
        uid: 'ana-uid',
        familyId: 'fam-a',
        role: 'GUARDIAN',
        displayName: 'Ana Silva',
        joinedAt: '2026-12-08T08:00:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'members', 'lucas-uid'), {
        uid: 'lucas-uid',
        familyId: 'fam-a',
        role: 'CHILD',
        displayName: 'Lucas',
        childId: 'lucas',
        joinedAt: '2026-12-08T08:05:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'children', 'lucas'), {
        id: 'lucas',
        familyId: 'fam-a',
        authUid: 'lucas-uid',
        name: 'Lucas',
        age: 7,
        avatarIcon: 'dino',
        pinHash: '1234',
        accessibilityPrefs: {
          fontScale: 1,
          theme: 'light',
          highContrast: false,
          dyslexiaFont: false,
          simpleMode: true,
          reducedMotion: false,
          soundEnabled: true,
        },
        createdAt: '2026-12-08T08:05:00.000Z',
        updatedAt: '2026-12-08T08:05:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'taskInstances', 'task-guardian-1'), {
        id: 'task-guardian-1',
        familyId: 'fam-a',
        templateId: 'tpl-1',
        childId: 'lucas',
        scheduledDate: '2026-12-08',
        period: 'AFTERNOON',
        orderIndex: 0,
        title: 'Lição de casa',
        icon: 'book',
        skillCategory: 'STUDIES',
        steps: [],
        confirmationLevel: 'GUARDIAN_REQUIRED',
        points: 30,
        choiceMode: 'NONE',
        status: 'IN_PROGRESS',
        hadHelpRequest: false,
        helpRequests: [],
        createdAt: '2026-12-08T09:00:00.000Z',
        updatedAt: '2026-12-08T09:00:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'taskInstances', 'task-auto-1'), {
        id: 'task-auto-1',
        familyId: 'fam-a',
        templateId: 'tpl-2',
        childId: 'lucas',
        scheduledDate: '2026-12-08',
        period: 'MORNING',
        orderIndex: 0,
        title: 'Escovar dentes',
        icon: 'tooth',
        skillCategory: 'SELF_CARE',
        steps: [],
        confirmationLevel: 'AUTO',
        points: 10,
        choiceMode: 'NONE',
        status: 'IN_PROGRESS',
        hadHelpRequest: false,
        helpRequests: [],
        createdAt: '2026-12-08T09:00:00.000Z',
        updatedAt: '2026-12-08T09:00:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'members', 'marina-uid'), {
        uid: 'marina-uid',
        familyId: 'fam-a',
        role: 'CHILD',
        displayName: 'Marina',
        childId: 'marina',
        joinedAt: '2026-12-08T08:06:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'children', 'marina'), {
        id: 'marina',
        familyId: 'fam-a',
        authUid: 'marina-uid',
        name: 'Marina',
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
        createdAt: '2026-12-08T08:06:00.000Z',
        updatedAt: '2026-12-08T08:06:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'taskInstances', 'task-marina-1'), {
        id: 'task-marina-1',
        familyId: 'fam-a',
        templateId: 'tpl-marina',
        childId: 'marina',
        scheduledDate: '2026-12-08',
        period: 'NIGHT',
        orderIndex: 0,
        title: 'Organizar mochila',
        icon: 'backpack',
        skillCategory: 'ORGANIZATION',
        steps: [],
        confirmationLevel: 'GUARDIAN_REQUIRED',
        points: 20,
        choiceMode: 'NONE',
        status: 'PENDING',
        hadHelpRequest: false,
        helpRequests: [],
        createdAt: '2026-12-08T09:00:00.000Z',
        updatedAt: '2026-12-08T09:00:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'invites', 'inv-pending'), {
        id: 'inv-pending',
        familyId: 'fam-a',
        code: 'PEND2026',
        createdBy: 'ana-uid',
        status: 'PENDING',
        expiresAt: '2027-01-01T00:00:00.000Z',
        createdAt: '2026-12-08T08:10:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'invites', 'inv-accepted'), {
        id: 'inv-accepted',
        familyId: 'fam-a',
        code: 'USED2026',
        createdBy: 'ana-uid',
        status: 'ACCEPTED',
        acceptedBy: 'bruno-uid',
        acceptedAt: '2026-12-08T08:15:00.000Z',
        expiresAt: '2027-01-01T00:00:00.000Z',
        createdAt: '2026-12-08T08:10:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-a', 'auditLogs', 'log-1'), {
        id: 'log-1',
        familyId: 'fam-a',
        actorUid: 'ana-uid',
        actorRole: 'GUARDIAN',
        action: 'FAMILY_CREATED',
        targetType: 'FAMILY',
        targetId: 'fam-a',
        createdAt: '2026-12-08T08:00:00.000Z',
      });

      // Family B
      await setDoc(doc(db, 'families', 'fam-b'), {
        id: 'fam-b',
        name: 'Família Souza',
        createdBy: 'carlos-uid',
        createdAt: '2026-12-08T08:00:00.000Z',
        updatedAt: '2026-12-08T08:00:00.000Z',
      });
      await setDoc(doc(db, 'families', 'fam-b', 'members', 'carlos-uid'), {
        uid: 'carlos-uid',
        familyId: 'fam-b',
        role: 'GUARDIAN',
        displayName: 'Carlos Souza',
        joinedAt: '2026-12-08T08:00:00.000Z',
      });
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it('blocks cross-family read and write between Family A and Family B', async () => {
    const carlosDb = testEnv.authenticatedContext('carlos-uid').firestore();
    await assertFails(getDoc(doc(carlosDb, 'families', 'fam-a')));
    await assertFails(getDoc(doc(carlosDb, 'families', 'fam-a', 'children', 'lucas')));
    await assertFails(
      setDoc(doc(carlosDb, 'families', 'fam-a', 'rewards', 'hack-rew'), {
        id: 'hack-rew',
        familyId: 'fam-a',
        title: 'Hack',
        icon: 'x',
        costPoints: 1,
        active: true,
        createdBy: 'carlos-uid',
        createdAt: '2026-12-08T10:00:00.000Z',
        updatedAt: '2026-12-08T10:00:00.000Z',
      }),
    );
  });

  it('prevents CHILD from approving GUARDIAN_REQUIRED tasks, altering points, or creating rewards', async () => {
    const lucasDb = testEnv.authenticatedContext('lucas-uid').firestore();

    await assertFails(
      updateDoc(doc(lucasDb, 'families', 'fam-a', 'taskInstances', 'task-guardian-1'), {
        status: 'COMPLETED',
        confirmedBy: 'lucas-uid',
        updatedAt: '2026-12-08T12:00:00.000Z',
      }),
    );

    await assertFails(
      updateDoc(doc(lucasDb, 'families', 'fam-a', 'taskInstances', 'task-guardian-1'), {
        points: 9999,
        updatedAt: '2026-12-08T12:00:00.000Z',
      }),
    );

    await assertSucceeds(
      updateDoc(doc(lucasDb, 'families', 'fam-a', 'taskInstances', 'task-guardian-1'), {
        status: 'AWAITING_CONFIRMATION',
        completedAt: '2026-12-08T12:00:00.000Z',
        updatedAt: '2026-12-08T12:00:00.000Z',
      }),
    );

    await assertFails(
      setDoc(doc(lucasDb, 'families', 'fam-a', 'rewards', 'rew-hack'), {
        id: 'rew-hack',
        familyId: 'fam-a',
        title: 'Free TV',
        icon: 'tv',
        costPoints: 1,
        active: true,
        createdBy: 'lucas-uid',
        createdAt: '2026-12-08T12:00:00.000Z',
        updatedAt: '2026-12-08T12:00:00.000Z',
      }),
    );

    await assertFails(
      setDoc(doc(lucasDb, 'families', 'fam-a', 'pointLedger', 'fake-credit'), {
        id: 'fake-credit',
        familyId: 'fam-a',
        childId: 'lucas',
        type: 'TASK_CREDIT',
        amount: 500,
        reason: 'Fake',
        referenceId: 'task-guardian-1',
        createdBy: 'lucas-uid',
        createdAt: '2026-12-08T12:00:00.000Z',
      }),
    );
  });

  it('allows CHILD to update own accessibilityPrefs and execute AUTO task, while GUARDIAN approves GUARDIAN_REQUIRED and ledger stays immutable', async () => {
    const lucasDb = testEnv.authenticatedContext('lucas-uid').firestore();
    const anaDb = testEnv.authenticatedContext('ana-uid').firestore();

    await assertSucceeds(
      updateDoc(doc(lucasDb, 'families', 'fam-a', 'children', 'lucas'), {
        accessibilityPrefs: {
          fontScale: 1.5,
          theme: 'dark',
          highContrast: true,
          dyslexiaFont: true,
          simpleMode: true,
          reducedMotion: true,
          soundEnabled: false,
        },
        updatedAt: '2026-12-08T12:10:00.000Z',
      }),
    );

    await assertFails(
      updateDoc(doc(lucasDb, 'families', 'fam-a', 'children', 'lucas'), {
        pinHash: '0000',
        updatedAt: '2026-12-08T12:11:00.000Z',
      }),
    );

    await assertSucceeds(
      updateDoc(doc(lucasDb, 'families', 'fam-a', 'taskInstances', 'task-auto-1'), {
        status: 'COMPLETED',
        completedAt: '2026-12-08T12:15:00.000Z',
        confirmedBy: 'AUTO',
        confirmedAt: '2026-12-08T12:15:00.000Z',
        updatedAt: '2026-12-08T12:15:00.000Z',
      }),
    );

    await assertSucceeds(
      setDoc(doc(anaDb, 'families', 'fam-a', 'pointLedger', 'task_task-auto-1'), {
        id: 'task_task-auto-1',
        familyId: 'fam-a',
        childId: 'lucas',
        type: 'TASK_CREDIT',
        amount: 10,
        reason: 'Escovar dentes',
        referenceId: 'task-auto-1',
        createdBy: 'ana-uid',
        createdAt: '2026-12-08T12:20:00.000Z',
      }),
    );

    const ledgerSnap = await getDoc(
      doc(anaDb, 'families', 'fam-a', 'pointLedger', 'task_task-auto-1'),
    );
    expect(ledgerSnap.exists()).toBe(true);

    await assertFails(
      updateDoc(doc(anaDb, 'families', 'fam-a', 'pointLedger', 'task_task-auto-1'), {
        amount: 999,
      }),
    );
  });

  it('executes full end-to-end Scenarios A–E with FirestoreTransactionRunner under active Security Rules', async () => {
    const anaDb = testEnv.authenticatedContext('ana-uid').firestore() as unknown as Firestore;
    const brunoDb = testEnv.authenticatedContext('bruno-uid').firestore() as unknown as Firestore;
    const lucasDb = testEnv.authenticatedContext('lucas-uid').firestore() as unknown as Firestore;

    const anaTx = new FirestoreTransactionRunner(anaDb);
    const brunoTx = new FirestoreTransactionRunner(brunoDb);
    const lucasTx = new FirestoreTransactionRunner(lucasDb);

    await createFamily(anaTx, {
      familyId: 'fam-e2e',
      familyName: 'Família Teste E2E',
      ownerUid: 'ana-uid',
      ownerName: 'Ana',
      ownerEmail: 'ana@silva.dev',
      nowIso: '2026-12-08T08:00:00.000Z',
    });

    await inviteGuardian(anaTx, {
      familyId: 'fam-e2e',
      actorUid: 'ana-uid',
      inviteId: 'inv-bruno',
      code: 'E2E2026',
      expiresAt: '2027-01-01T00:00:00.000Z',
      nowIso: '2026-12-08T08:05:00.000Z',
    });

    await acceptGuardianInvite(brunoTx, {
      familyId: 'fam-e2e',
      code: 'E2E2026',
      uid: 'bruno-uid',
      displayName: 'Bruno',
      email: 'bruno@silva.dev',
      nowIso: '2026-12-08T08:10:00.000Z',
    });

    await upsertChildProfile(anaTx, {
      familyId: 'fam-e2e',
      actorUid: 'ana-uid',
      childId: 'lucas',
      authUid: 'lucas-uid',
      name: 'Lucas',
      age: 7,
      avatarIcon: 'dino',
      pinHash: '1234',
      nowIso: '2026-12-08T08:15:00.000Z',
    });

    await upsertReward(anaTx, 'ana-uid', {
      id: 'rew-1',
      familyId: 'fam-e2e',
      title: 'Escolher filme',
      icon: 'film',
      costPoints: 25,
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T08:20:00.000Z',
      updatedAt: '2026-12-08T08:20:00.000Z',
    });

    await upsertTaskTemplate(anaTx, 'ana-uid', {
      id: 'tpl-main',
      familyId: 'fam-e2e',
      childId: 'lucas',
      title: 'Ler capítulo do livro',
      icon: 'book',
      skillCategory: 'STUDIES',
      steps: [{ id: 's1', title: 'Ler 10 páginas', order: 0 }],
      recurrence: { frequency: 'ONCE', startDate: '2026-12-08' },
      period: 'AFTERNOON',
      confirmationLevel: 'GUARDIAN_REQUIRED',
      points: 30,
      choiceMode: 'NONE',
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T08:25:00.000Z',
      updatedAt: '2026-12-08T08:25:00.000Z',
    });

    const trioBase = {
      familyId: 'fam-e2e',
      childId: 'lucas',
      icon: 'star',
      skillCategory: 'COEXISTENCE' as const,
      steps: [],
      recurrence: { frequency: 'ONCE' as const, startDate: '2026-12-08' },
      period: 'MORNING' as const,
      confirmationLevel: 'AUTO' as const,
      points: 10,
      choiceMode: 'PICK_ONE_OF_THREE' as const,
      choiceGroupId: 'trio-1',
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T08:25:00.000Z',
      updatedAt: '2026-12-08T08:25:00.000Z',
    };

    await upsertTaskTemplate(anaTx, 'ana-uid', { ...trioBase, id: 't1', title: 'Opt 1' });
    await upsertTaskTemplate(anaTx, 'ana-uid', { ...trioBase, id: 't2', title: 'Opt 2' });
    await upsertTaskTemplate(anaTx, 'ana-uid', { ...trioBase, id: 't3', title: 'Opt 3' });

    await materializeDailyTasks(anaTx, {
      familyId: 'fam-e2e',
      childId: 'lucas',
      dateStr: '2026-12-08',
      nowIso: '2026-12-08T08:30:00.000Z',
    });

    const choiceRes = await chooseTaskOption(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      chosenInstanceId: 't1_2026-12-08',
      startImmediately: true,
      nowIso: '2026-12-08T09:00:00.000Z',
    });
    expect(choiceRes.skipped.every((s) => s.status === 'SKIPPED_BY_CHOICE')).toBe(true);

    const autoComplete = await completeTask(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      instanceId: 't1_2026-12-08',
      nowIso: '2026-12-08T09:10:00.000Z',
    });
    expect(autoComplete.task.status).toBe('COMPLETED');
    expect(autoComplete.pointsCredited).toBe(true);

    const mainId = 'tpl-main_2026-12-08';
    await startOrResumeTask(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      instanceId: mainId,
      nowIso: '2026-12-08T14:00:00.000Z',
    });
    await pauseTask(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      instanceId: mainId,
      nowIso: '2026-12-08T14:05:00.000Z',
    });
    await startOrResumeTask(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      instanceId: mainId,
      nowIso: '2026-12-08T14:10:00.000Z',
    });
    await requestTaskHelp(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      instanceId: mainId,
      tag: 'DID_NOT_UNDERSTAND',
      message: 'Ajuda no capítulo 2',
      nowIso: '2026-12-08T14:15:00.000Z',
    });
    await startOrResumeTask(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      instanceId: mainId,
      nowIso: '2026-12-08T14:20:00.000Z',
    });
    await completeTask(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      instanceId: mainId,
      nowIso: '2026-12-08T14:30:00.000Z',
    });

    // Repeated/double approval by two guardians credits strictly once
    const c1 = await confirmTask(anaTx, {
      familyId: 'fam-e2e',
      actorUid: 'ana-uid',
      instanceId: mainId,
      nowIso: '2026-12-08T15:00:00.000Z',
    });
    const c2 = await confirmTask(brunoTx, {
      familyId: 'fam-e2e',
      actorUid: 'bruno-uid',
      instanceId: mainId,
      nowIso: '2026-12-08T15:00:01.000Z',
    });
    expect(c1.confirmedNow).toBe(true);
    expect(c2.confirmedNow).toBe(false);
    expect(c2.alreadyConfirmed).toBe(true);

    // Concurrent race on a second task still guarantees strictly 1 ledger credit
    await upsertTaskTemplate(anaTx, 'ana-uid', {
      id: 'tpl-race',
      familyId: 'fam-e2e',
      childId: 'lucas',
      title: 'Tarefa concorrente',
      icon: 'check',
      skillCategory: 'ORGANIZATION',
      steps: [],
      recurrence: { frequency: 'ONCE', startDate: '2026-12-08' },
      period: 'NIGHT',
      confirmationLevel: 'GUARDIAN_REQUIRED',
      points: 15,
      choiceMode: 'NONE',
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T08:25:00.000Z',
      updatedAt: '2026-12-08T08:25:00.000Z',
    });
    await materializeDailyTasks(anaTx, {
      familyId: 'fam-e2e',
      childId: 'lucas',
      dateStr: '2026-12-08',
      nowIso: '2026-12-08T08:30:00.000Z',
    });
    const raceId = 'tpl-race_2026-12-08';
    await startOrResumeTask(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      instanceId: raceId,
      nowIso: '2026-12-08T15:10:00.000Z',
    });
    await completeTask(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      instanceId: raceId,
      nowIso: '2026-12-08T15:15:00.000Z',
    });
    const raceResults = await Promise.allSettled([
      confirmTask(anaTx, {
        familyId: 'fam-e2e',
        actorUid: 'ana-uid',
        instanceId: raceId,
        nowIso: '2026-12-08T15:20:00.000Z',
      }),
      confirmTask(brunoTx, {
        familyId: 'fam-e2e',
        actorUid: 'bruno-uid',
        instanceId: raceId,
        nowIso: '2026-12-08T15:20:01.000Z',
      }),
    ]);
    const confirmedWins = raceResults.filter(
      (r) => r.status === 'fulfilled' && r.value.confirmedNow,
    );
    expect(confirmedWins).toHaveLength(1);

    // Redemption + reversal -> ON_HOLD_BALANCE
    const red = await requestRedemption(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      childId: 'lucas',
      rewardId: 'rew-1',
      redemptionId: 'red-e2e-1',
      idempotencyKey: 'idem-e2e-1',
      nowIso: '2026-12-08T16:00:00.000Z',
    });
    // 10 (AUTO) + 30 (main) + 15 (race) = 55 total; 55 - 25 reserved = 30 available
    expect(red.balance.totalPoints).toBe(55);
    expect(red.balance.availablePoints).toBe(30);

    // Reverting mainId (30 pts) leaves 25 pts (exact match) -> still holds if another 15 pt redemption or revert raceId too:
    // Let's request a second 25-pt redemption first (reserved = 50, total = 55, available = 5), then revert mainId (total drops to 25 -> 2nd redemption goes ON_HOLD_BALANCE!)
    await requestRedemption(lucasTx, {
      familyId: 'fam-e2e',
      actorUid: 'lucas-uid',
      childId: 'lucas',
      rewardId: 'rew-1',
      redemptionId: 'red-e2e-2',
      idempotencyKey: 'idem-e2e-2',
      nowIso: '2026-12-08T16:05:00.000Z',
    });

    const rev = await revertCompletedTask(anaTx, {
      familyId: 'fam-e2e',
      actorUid: 'ana-uid',
      instanceId: mainId,
      reason: 'Revisão de teste',
      nowIso: '2026-12-08T17:00:00.000Z',
    });
    expect(rev.heldRedemptions.map((r) => r.id)).toEqual(['red-e2e-2']);

    const summary = await getChildProgressSummary(anaTx, {
      familyId: 'fam-e2e',
      actorUid: 'ana-uid',
      childId: 'lucas',
    });
    expect(summary.balance.totalPoints).toBe(25);
    expect(summary.balance.reservedPoints).toBe(25);
    expect(summary.balance.availablePoints).toBe(0);
    expect(summary.achievements.map((a) => a.code)).toContain('BRAVE_COMMUNICATOR');
  });

  it('denies unauthenticated access to family data and invites', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'families', 'fam-a')));
    await assertFails(getDoc(doc(anonDb, 'families', 'fam-a', 'children', 'lucas')));
    await assertFails(getDoc(doc(anonDb, 'families', 'fam-a', 'invites', 'inv-pending')));
    await assertFails(
      setDoc(doc(anonDb, 'families', 'fam-anon'), {
        id: 'fam-anon',
        name: 'Família Anon',
        createdBy: 'anon',
        createdAt: '2026-12-08T08:00:00.000Z',
        updatedAt: '2026-12-08T08:00:00.000Z',
      }),
    );
  });

  it('enforces cross-child isolation within the same family', async () => {
    const lucasDb = testEnv.authenticatedContext('lucas-uid').firestore();
    await assertFails(getDoc(doc(lucasDb, 'families', 'fam-a', 'children', 'marina')));
    await assertFails(
      updateDoc(doc(lucasDb, 'families', 'fam-a', 'children', 'marina'), {
        updatedAt: '2026-12-08T12:00:00.000Z',
      }),
    );
    await assertFails(getDoc(doc(lucasDb, 'families', 'fam-a', 'taskInstances', 'task-marina-1')));
    await assertFails(
      updateDoc(doc(lucasDb, 'families', 'fam-a', 'taskInstances', 'task-marina-1'), {
        status: 'IN_PROGRESS',
        updatedAt: '2026-12-08T12:00:00.000Z',
      }),
    );
    await assertFails(
      setDoc(doc(lucasDb, 'families', 'fam-a', 'redemptions', 'red-for-marina'), {
        id: 'red-for-marina',
        familyId: 'fam-a',
        childId: 'marina',
        rewardId: 'rew-1',
        rewardTitle: 'Filme',
        costPoints: 10,
        idempotencyKey: 'idem-cross',
        status: 'REDEMPTION_REQUESTED',
        requestedAt: '2026-12-08T12:00:00.000Z',
      }),
    );
    await assertFails(
      setDoc(doc(lucasDb, 'families', 'fam-a', 'skillsProgress', 'marina_STUDIES'), {
        id: 'marina_STUDIES',
        familyId: 'fam-a',
        childId: 'marina',
        category: 'STUDIES',
        xp: 20,
        stage: 'SEED',
        distinctActiveDays: ['2026-12-08'],
        dailyXpMap: { '2026-12-08': 20 },
        autonomousCompletions: 1,
        helpAssistedCompletions: 0,
        updatedAt: '2026-12-08T12:00:00.000Z',
      }),
    );
  });

  it('protects auditLogs, member PII, and accepted invites from unauthorized access', async () => {
    const lucasDb = testEnv.authenticatedContext('lucas-uid').firestore();
    const outsiderDb = testEnv.authenticatedContext('outsider-uid').firestore();

    await assertFails(getDoc(doc(lucasDb, 'families', 'fam-a', 'auditLogs', 'log-1')));
    await assertFails(getDoc(doc(lucasDb, 'families', 'fam-a', 'members', 'ana-uid')));
    await assertFails(
      setDoc(doc(lucasDb, 'families', 'fam-a', 'invites', 'inv-child'), {
        id: 'inv-child',
        familyId: 'fam-a',
        code: 'CHILD99',
        createdBy: 'lucas-uid',
        status: 'PENDING',
        expiresAt: '2027-01-01T00:00:00.000Z',
        createdAt: '2026-12-08T12:00:00.000Z',
      }),
    );
    await assertFails(
      updateDoc(doc(outsiderDb, 'families', 'fam-a', 'invites', 'inv-accepted'), {
        status: 'ACCEPTED',
        acceptedBy: 'outsider-uid',
        acceptedAt: '2026-12-08T12:00:00.000Z',
      }),
    );
  });

  it('keeps pointLedger and auditLogs strictly append-only even for GUARDIAN', async () => {
    const anaDb = testEnv.authenticatedContext('ana-uid').firestore();
    await assertSucceeds(
      setDoc(doc(anaDb, 'families', 'fam-a', 'pointLedger', 'task_task-auto-1'), {
        id: 'task_task-auto-1',
        familyId: 'fam-a',
        childId: 'lucas',
        type: 'TASK_CREDIT',
        amount: 10,
        reason: 'Escovar dentes',
        referenceId: 'task-auto-1',
        createdBy: 'ana-uid',
        createdAt: '2026-12-08T12:20:00.000Z',
      }),
    );

    await assertFails(
      updateDoc(doc(anaDb, 'families', 'fam-a', 'pointLedger', 'task_task-auto-1'), {
        amount: 999,
      }),
    );
    await assertFails(
      deleteDoc(doc(anaDb, 'families', 'fam-a', 'pointLedger', 'task_task-auto-1')),
    );
    await assertFails(
      updateDoc(doc(anaDb, 'families', 'fam-a', 'auditLogs', 'log-1'), {
        action: 'TAMPERED',
      }),
    );
    await assertFails(deleteDoc(doc(anaDb, 'families', 'fam-a', 'auditLogs', 'log-1')));
  });

  it('allows CHILD to toggle guided steps and reorder shift tasks under active Security Rules', async () => {
    const anaDb = testEnv.authenticatedContext('ana-uid').firestore() as unknown as Firestore;
    const lucasDb = testEnv.authenticatedContext('lucas-uid').firestore() as unknown as Firestore;
    const anaTx = new FirestoreTransactionRunner(anaDb);
    const lucasTx = new FirestoreTransactionRunner(lucasDb);

    await upsertTaskTemplate(anaTx, 'ana-uid', {
      id: 'tpl-step-1',
      familyId: 'fam-a',
      childId: 'lucas',
      title: 'Arrumar mesa',
      icon: 'star',
      skillCategory: 'ORGANIZATION',
      steps: [
        { id: 'st-1', title: 'Guardar cadernos', order: 0 },
        { id: 'st-2', title: 'Passar pano', order: 1 },
      ],
      recurrence: { frequency: 'ONCE', startDate: '2026-12-09' },
      period: 'AFTERNOON',
      confirmationLevel: 'AUTO',
      points: 10,
      choiceMode: 'FREE_ORDER',
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T09:00:00.000Z',
      updatedAt: '2026-12-08T09:00:00.000Z',
    });
    await upsertTaskTemplate(anaTx, 'ana-uid', {
      id: 'tpl-step-2',
      familyId: 'fam-a',
      childId: 'lucas',
      title: 'Ler história',
      icon: 'book',
      skillCategory: 'STUDIES',
      steps: [],
      recurrence: { frequency: 'ONCE', startDate: '2026-12-09' },
      period: 'AFTERNOON',
      confirmationLevel: 'AUTO',
      points: 10,
      choiceMode: 'FREE_ORDER',
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T09:00:00.000Z',
      updatedAt: '2026-12-08T09:00:00.000Z',
    });
    await materializeDailyTasks(anaTx, {
      familyId: 'fam-a',
      childId: 'lucas',
      dateStr: '2026-12-09',
      nowIso: '2026-12-09T08:00:00.000Z',
    });

    const reordered = await reorderShiftTasks(lucasTx, {
      familyId: 'fam-a',
      actorUid: 'lucas-uid',
      childId: 'lucas',
      scheduledDate: '2026-12-09',
      period: 'AFTERNOON',
      orderedInstanceIds: ['tpl-step-2_2026-12-09', 'tpl-step-1_2026-12-09'],
      nowIso: '2026-12-09T13:00:00.000Z',
    });
    expect(reordered.map((t) => t.id)).toEqual(['tpl-step-2_2026-12-09', 'tpl-step-1_2026-12-09']);

    await startOrResumeTask(lucasTx, {
      familyId: 'fam-a',
      actorUid: 'lucas-uid',
      instanceId: 'tpl-step-1_2026-12-09',
      nowIso: '2026-12-09T14:00:00.000Z',
    });
    const updatedStep = await toggleTaskStep(lucasTx, {
      familyId: 'fam-a',
      actorUid: 'lucas-uid',
      instanceId: 'tpl-step-1_2026-12-09',
      stepId: 'st-1',
      nowIso: '2026-12-09T14:05:00.000Z',
    });
    expect(updatedStep.steps[0]?.completed).toBe(true);
  });

  it('runs the Web routine and school agenda CRUD through the real rules', async () => {
    const tx = new FirestoreTransactionRunner(
      testEnv.authenticatedContext('ana-uid').firestore() as unknown as Firestore,
    );
    const familyId = 'fam-a';
    const actorUid = 'ana-uid';
    const nowIso = '2026-12-28T12:00:00.000Z';
    const todayStr = '2026-12-28';
    await upsertChildProfile(tx, {
      familyId,
      actorUid,
      childId: 'lucas',
      authUid: 'lucas-uid',
      name: 'Lucas',
      age: 7,
      avatarIcon: 'sprout',
      pinHash: '1234',
      accessibilityPrefs: DEFAULT_ACCESSIBILITY_PREFERENCES,
      nowIso,
    });
    const template: TaskTemplate = {
      id: 'routine-1',
      familyId,
      childId: 'lucas',
      title: 'Regar as plantas',
      icon: 'sprout',
      skillCategory: 'ORGANIZATION',
      steps: [{ id: 's1', title: 'Encher o regador', order: 0 }],
      recurrence: { frequency: 'DAILY', startDate: todayStr },
      period: 'MORNING',
      scheduledTime: '08:00',
      confirmationLevel: 'AUTO',
      points: 10,
      choiceMode: 'NONE',
      active: true,
      createdBy: actorUid,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const base = { familyId, actorUid, todayStr, nowIso };
    const todayTasks = () =>
      tx.direct.tasks.listInstancesByChildAndDate(familyId, 'lucas', todayStr);

    await saveTaskActivity(tx, { ...base, templates: [template] });
    expect(await todayTasks()).toHaveLength(1);

    const untimed = { ...template };
    delete untimed.scheduledTime;
    await saveTaskActivity(tx, {
      ...base,
      templates: [{ ...untimed, title: 'Regar o jardim' }],
      replaceTemplateIds: [template.id],
    });
    expect((await todayTasks())[0]?.title).toBe('Regar o jardim');
    expect(await listTaskTemplates(tx, base)).toHaveLength(1);

    // Weekly panel, revision and store reads used by the Web screens.
    const childTx = new FirestoreTransactionRunner(
      testEnv.authenticatedContext('lucas-uid').firestore() as unknown as Firestore,
    );
    const [instance] = await todayTasks();
    const asChild = { familyId, actorUid: 'lucas-uid', instanceId: instance!.id, nowIso };
    const asGuardian = { ...asChild, actorUid };
    const week = { ...base, weekStart: todayStr, weekEnd: '2027-01-03', today: todayStr };
    await saveTaskActivity(tx, {
      ...base,
      templates: [{ ...untimed, title: 'Regar o jardim', confirmationLevel: 'GUARDIAN_REQUIRED' }],
      replaceTemplateIds: [template.id],
    });
    await startOrResumeTask(childTx, asChild);
    await completeTask(childTx, asChild);
    expect((await getGuardianBoard(tx, week)).queue).toHaveLength(1);
    await requestTaskRevision(tx, { ...asGuardian, note: 'Faltou um vaso' });
    await startOrResumeTask(childTx, asChild);
    // Resubmitted later: its alert is a new document, which a child is allowed to create.
    await completeTask(childTx, { ...asChild, nowIso: '2026-12-28T13:00:00.000Z' });
    await confirmTask(tx, asGuardian);
    const board = await getGuardianBoard(tx, week);
    expect(board.history[0]?.confirmedBy).toBe(actorUid);
    expect(board.weekTasks).toHaveLength(7);

    const reward = {
      id: 'reward-1',
      familyId,
      title: 'Cinema',
      icon: 'star',
      costPoints: 10,
      active: true,
      createdBy: actorUid,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await upsertReward(tx, actorUid, reward);
    expect(await listRewards(tx, base)).toHaveLength(1);
    await requestRedemption(childTx, {
      familyId,
      actorUid: 'lucas-uid',
      childId: 'lucas',
      rewardId: reward.id,
      redemptionId: 'red-1',
      idempotencyKey: 'key-1',
      nowIso,
    });
    expect(await listOpenRedemptions(tx, base)).toHaveLength(1);
    await resolveRedemption(tx, { ...base, redemptionId: 'red-1', decision: 'APPROVE' });
    expect(await listOpenRedemptions(tx, base)).toEqual([]);
    await upsertReward(tx, actorUid, { ...reward, active: false });
    expect(await listRewards(tx, base)).toEqual([]);

    await retireTaskTemplates(tx, { ...base, templateIds: [template.id] });
    expect((await todayTasks())[0]?.status).toBe('COMPLETED');

    const event: SchoolEvent = {
      id: 'evt-1',
      familyId,
      childId: 'lucas',
      title: 'Prova',
      type: 'EXAM',
      date: todayStr,
      createdBy: actorUid,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await upsertSchoolEvent(tx, actorUid, event);
    await upsertSchoolEvent(tx, actorUid, { ...event, title: 'Prova de história' });
    expect((await listSchoolEvents(tx, base))[0]?.title).toBe('Prova de história');
    await deleteSchoolEvent(tx, { familyId, actorUid, eventId: event.id });
    expect(await listSchoolEvents(tx, base)).toEqual([]);
  });
});
