import { describe, expect, it } from 'vitest';
import {
  InMemoryStore,
  InsufficientBalanceError,
  type TaskTemplate,
  UnauthorizedActorError,
} from '@parenting-tools/domain';
import {
  acceptGuardianInvite,
  chooseTaskOption,
  completeTask,
  confirmTask,
  confirmTasksBatch,
  createFamily,
  getChildProgressSummary,
  inviteGuardian,
  materializeDailyTasks,
  requestRedemption,
  requestTaskHelp,
  resolveRedemption,
  revertCompletedTask,
  startOrResumeTask,
  updateChildAccessibilityPrefs,
  upsertChildProfile,
  upsertReward,
  upsertTaskTemplate,
} from '../src/index.js';

async function setupFamiliaSilva() {
  const store = new InMemoryStore();

  await createFamily(store, {
    familyId: 'fam-silva',
    familyName: 'Família Silva',
    ownerUid: 'ana-uid',
    ownerName: 'Ana Silva',
    ownerEmail: 'ana@silva.dev',
    nowIso: '2026-12-08T08:00:00.000Z',
  });

  await inviteGuardian(store, {
    familyId: 'fam-silva',
    actorUid: 'ana-uid',
    inviteId: 'inv-1',
    code: 'SILVA2026',
    expiresAt: '2026-12-15T23:59:59.000Z',
    nowIso: '2026-12-08T08:05:00.000Z',
  });

  await acceptGuardianInvite(store, {
    familyId: 'fam-silva',
    code: 'SILVA2026',
    uid: 'bruno-uid',
    displayName: 'Bruno Silva',
    email: 'bruno@silva.dev',
    nowIso: '2026-12-08T08:10:00.000Z',
  });

  await upsertChildProfile(store, {
    familyId: 'fam-silva',
    actorUid: 'ana-uid',
    childId: 'lucas',
    authUid: 'lucas-uid',
    name: 'Lucas',
    age: 7,
    avatarIcon: 'dino',
    pinHash: 'pin-1234',
    accessibilityPrefs: {
      simpleMode: true,
      fontScale: 1.3,
      dyslexiaFont: true,
    },
    nowIso: '2026-12-08T08:15:00.000Z',
  });

  await upsertChildProfile(store, {
    familyId: 'fam-silva',
    actorUid: 'bruno-uid',
    childId: 'marina',
    authUid: 'marina-uid',
    name: 'Marina',
    age: 13,
    avatarIcon: 'planet',
    pinHash: 'pin-5678',
    nowIso: '2026-12-08T08:20:00.000Z',
  });

  return store;
}

describe('Application Use Cases — Scenarios A through E', () => {
  it('Scenario A: choice block 1-of-3 skips non-chosen siblings without penalty', async () => {
    const store = await setupFamiliaSilva();
    const base: Omit<TaskTemplate, 'id' | 'title'> = {
      familyId: 'fam-silva',
      childId: 'lucas',
      icon: 'star',
      skillCategory: 'COEXISTENCE',
      steps: [],
      recurrence: { frequency: 'ONCE', startDate: '2026-12-08' },
      period: 'AFTERNOON',
      confirmationLevel: 'AUTO',
      points: 15,
      choiceMode: 'PICK_ONE_OF_THREE',
      choiceGroupId: 'trio-tarde',
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T09:00:00.000Z',
      updatedAt: '2026-12-08T09:00:00.000Z',
    };

    await upsertTaskTemplate(store, 'ana-uid', { ...base, id: 'opt-1', title: 'Regar plantas' });
    await upsertTaskTemplate(store, 'ana-uid', { ...base, id: 'opt-2', title: 'Dobrar meias' });
    await upsertTaskTemplate(store, 'ana-uid', { ...base, id: 'opt-3', title: 'Alimentar o pet' });

    await materializeDailyTasks(store, {
      familyId: 'fam-silva',
      childId: 'lucas',
      dateStr: '2026-12-08',
      nowIso: '2026-12-08T09:05:00.000Z',
    });

    const outcome = await chooseTaskOption(store, {
      familyId: 'fam-silva',
      actorUid: 'lucas-uid',
      chosenInstanceId: 'opt-2_2026-12-08',
      startImmediately: true,
      nowIso: '2026-12-08T14:00:00.000Z',
    });

    expect(outcome.chosen.status).toBe('IN_PROGRESS');
    expect(outcome.skipped).toHaveLength(2);
    expect(outcome.skipped.every((t) => t.status === 'SKIPPED_BY_CHOICE')).toBe(true);
  });

  it('Scenario B & C: help request generates priority alert, concurrent confirm by Ana & Bruno credits points strictly once', async () => {
    const store = await setupFamiliaSilva();
    await upsertTaskTemplate(store, 'ana-uid', {
      id: 'tpl-math',
      familyId: 'fam-silva',
      childId: 'lucas',
      title: 'Lição de matemática',
      icon: 'book',
      skillCategory: 'STUDIES',
      steps: [{ id: 's1', title: 'Abrir caderno', order: 0 }],
      recurrence: { frequency: 'DAILY', startDate: '2026-12-08' },
      period: 'AFTERNOON',
      confirmationLevel: 'GUARDIAN_REQUIRED',
      points: 30,
      choiceMode: 'NONE',
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T09:00:00.000Z',
      updatedAt: '2026-12-08T09:00:00.000Z',
    });

    await materializeDailyTasks(store, {
      familyId: 'fam-silva',
      childId: 'lucas',
      dateStr: '2026-12-08',
      nowIso: '2026-12-08T09:05:00.000Z',
    });

    const instanceId = 'tpl-math_2026-12-08';

    await startOrResumeTask(store, {
      familyId: 'fam-silva',
      actorUid: 'lucas-uid',
      instanceId,
      nowIso: '2026-12-08T15:00:00.000Z',
    });

    await requestTaskHelp(store, {
      familyId: 'fam-silva',
      actorUid: 'lucas-uid',
      instanceId,
      tag: 'DID_NOT_UNDERSTAND',
      message: 'Dúvida na conta de divisão',
      nowIso: '2026-12-08T15:05:00.000Z',
    });

    const alerts = await store.alerts.listAlerts('fam-silva');
    expect(alerts.some((a) => a.type === 'HELP_REQUESTED' && a.severity === 'PRIORITY')).toBe(true);

    // Child cannot confirm own GUARDIAN_REQUIRED task
    await startOrResumeTask(store, {
      familyId: 'fam-silva',
      actorUid: 'lucas-uid',
      instanceId,
      nowIso: '2026-12-08T15:15:00.000Z',
    });

    const completed = await completeTask(store, {
      familyId: 'fam-silva',
      actorUid: 'lucas-uid',
      instanceId,
      nowIso: '2026-12-08T15:20:00.000Z',
    });
    expect(completed.task.status).toBe('AWAITING_CONFIRMATION');
    expect(completed.pointsCredited).toBe(false);

    await expect(
      confirmTask(store, {
        familyId: 'fam-silva',
        actorUid: 'lucas-uid',
        instanceId,
        nowIso: '2026-12-08T15:21:00.000Z',
      }),
    ).rejects.toThrow(UnauthorizedActorError);

    // Ana and Bruno click Approve concurrently
    const [anaResult, brunoResult] = await Promise.all([
      confirmTask(store, {
        familyId: 'fam-silva',
        actorUid: 'ana-uid',
        instanceId,
        nowIso: '2026-12-08T15:25:00.000Z',
      }),
      confirmTask(store, {
        familyId: 'fam-silva',
        actorUid: 'bruno-uid',
        instanceId,
        nowIso: '2026-12-08T15:25:01.000Z',
      }),
    ]);

    expect(anaResult.confirmedNow).toBe(true);
    expect(brunoResult.confirmedNow).toBe(false);
    expect(brunoResult.alreadyConfirmed).toBe(true);

    const summary = await getChildProgressSummary(store, {
      familyId: 'fam-silva',
      actorUid: 'ana-uid',
      childId: 'lucas',
    });
    expect(summary.balance.totalPoints).toBe(30);
    expect(summary.ledger).toHaveLength(1);
    expect(summary.achievements.map((a) => a.code)).toContain('BRAVE_COMMUNICATOR');
  });

  it('Scenario C + E: atomic redemption reservation, double-click idempotency, reversal and ON_HOLD_BALANCE', async () => {
    const store = await setupFamiliaSilva();

    await upsertReward(store, 'ana-uid', {
      id: 'rew-movie',
      familyId: 'fam-silva',
      title: 'Escolher o filme de sexta',
      icon: 'film',
      costPoints: 40,
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T09:00:00.000Z',
      updatedAt: '2026-12-08T09:00:00.000Z',
    });

    await upsertReward(store, 'ana-uid', {
      id: 'rew-park',
      familyId: 'fam-silva',
      title: 'Passeio no parque',
      icon: 'tree',
      costPoints: 30,
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T09:00:00.000Z',
      updatedAt: '2026-12-08T09:00:00.000Z',
    });

    // Two tasks worth 40 + 30 = 70 points
    await upsertTaskTemplate(store, 'ana-uid', {
      id: 'tpl-1',
      familyId: 'fam-silva',
      childId: 'marina',
      title: 'Arrumar quarto',
      icon: 'bed',
      skillCategory: 'ORGANIZATION',
      steps: [],
      recurrence: { frequency: 'ONCE', startDate: '2026-12-08' },
      period: 'MORNING',
      confirmationLevel: 'GUARDIAN_REQUIRED',
      points: 40,
      choiceMode: 'NONE',
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T09:00:00.000Z',
      updatedAt: '2026-12-08T09:00:00.000Z',
    });

    await upsertTaskTemplate(store, 'ana-uid', {
      id: 'tpl-2',
      familyId: 'fam-silva',
      childId: 'marina',
      title: 'Estudar inglês',
      icon: 'book',
      skillCategory: 'STUDIES',
      steps: [],
      recurrence: { frequency: 'ONCE', startDate: '2026-12-08' },
      period: 'AFTERNOON',
      confirmationLevel: 'GUARDIAN_REQUIRED',
      points: 30,
      choiceMode: 'NONE',
      active: true,
      createdBy: 'ana-uid',
      createdAt: '2026-12-08T09:00:00.000Z',
      updatedAt: '2026-12-08T09:00:00.000Z',
    });

    await materializeDailyTasks(store, {
      familyId: 'fam-silva',
      childId: 'marina',
      dateStr: '2026-12-08',
      nowIso: '2026-12-08T09:05:00.000Z',
    });

    for (const id of ['tpl-1_2026-12-08', 'tpl-2_2026-12-08']) {
      await startOrResumeTask(store, {
        familyId: 'fam-silva',
        actorUid: 'marina-uid',
        instanceId: id,
        nowIso: '2026-12-08T10:00:00.000Z',
      });
      await completeTask(store, {
        familyId: 'fam-silva',
        actorUid: 'marina-uid',
        instanceId: id,
        nowIso: '2026-12-08T11:00:00.000Z',
      });
    }

    // Batch confirm both
    await confirmTasksBatch(store, {
      familyId: 'fam-silva',
      actorUid: 'bruno-uid',
      instanceIds: ['tpl-1_2026-12-08', 'tpl-2_2026-12-08'],
      nowIso: '2026-12-08T12:00:00.000Z',
    });

    // Double-click redemption with same idempotencyKey reserves only once
    const r1 = await requestRedemption(store, {
      familyId: 'fam-silva',
      actorUid: 'marina-uid',
      childId: 'marina',
      rewardId: 'rew-movie',
      redemptionId: 'red-1',
      idempotencyKey: 'idem-movie-1',
      nowIso: '2026-12-08T13:00:00.000Z',
    });
    const r1Dup = await requestRedemption(store, {
      familyId: 'fam-silva',
      actorUid: 'marina-uid',
      childId: 'marina',
      rewardId: 'rew-movie',
      redemptionId: 'red-1-dup',
      idempotencyKey: 'idem-movie-1',
      nowIso: '2026-12-08T13:00:01.000Z',
    });

    expect(r1.createdNow).toBe(true);
    expect(r1Dup.createdNow).toBe(false);
    expect(r1.balance.reservedPoints).toBe(40);
    expect(r1.balance.availablePoints).toBe(30);

    // Second redemption fits exactly in remaining 30 available points
    const r2 = await requestRedemption(store, {
      familyId: 'fam-silva',
      actorUid: 'marina-uid',
      childId: 'marina',
      rewardId: 'rew-park',
      redemptionId: 'red-2',
      idempotencyKey: 'idem-park-1',
      nowIso: '2026-12-08T13:05:00.000Z',
    });
    expect(r2.balance.availablePoints).toBe(0);

    // Extra redemption fails with InsufficientBalanceError
    await expect(
      requestRedemption(store, {
        familyId: 'fam-silva',
        actorUid: 'marina-uid',
        childId: 'marina',
        rewardId: 'rew-park',
        redemptionId: 'red-3',
        idempotencyKey: 'idem-park-2',
        nowIso: '2026-12-08T13:06:00.000Z',
      }),
    ).rejects.toThrow(InsufficientBalanceError);

    // Guardian reverts tpl-2 (30 pts): net points drop to 40 -> red-2 (30 pts) moves to ON_HOLD_BALANCE!
    const revert = await revertCompletedTask(store, {
      familyId: 'fam-silva',
      actorUid: 'ana-uid',
      instanceId: 'tpl-2_2026-12-08',
      reason: 'Tarefa incompleta',
      nowIso: '2026-12-08T14:00:00.000Z',
    });

    expect(revert.task.status).toBe('REVISED');
    expect(revert.reversalCreated).toBe(true);
    expect(revert.heldRedemptions.map((r) => r.id)).toEqual(['red-2']);

    // Cannot approve held redemption without sufficient balance
    await expect(
      resolveRedemption(store, {
        familyId: 'fam-silva',
        actorUid: 'ana-uid',
        redemptionId: 'red-2',
        decision: 'APPROVE',
        nowIso: '2026-12-08T14:05:00.000Z',
      }),
    ).rejects.toThrow(InsufficientBalanceError);

    // Approving red-1 (40 pts) succeeds cleanly
    const approved = await resolveRedemption(store, {
      familyId: 'fam-silva',
      actorUid: 'ana-uid',
      redemptionId: 'red-1',
      decision: 'APPROVE',
      nowIso: '2026-12-08T14:10:00.000Z',
    });
    expect(approved.redemption.status).toBe('APPROVED');
    expect(approved.balance.totalPoints).toBe(0);
    expect(approved.balance.reservedPoints).toBe(0);
  });

  it('persists accessibility preferences per child', async () => {
    const store = await setupFamiliaSilva();
    const updated = await updateChildAccessibilityPrefs(store, {
      familyId: 'fam-silva',
      actorUid: 'ana-uid',
      childId: 'marina',
      prefs: {
        theme: 'dark',
        highContrast: true,
        fontScale: 1.5,
        reducedMotion: true,
        soundEnabled: false,
      },
      nowIso: '2026-12-08T16:00:00.000Z',
    });

    expect(updated.theme).toBe('dark');
    expect(updated.highContrast).toBe(true);
    expect(updated.fontScale).toBe(1.5);
    expect(updated.simpleMode).toBe(false);

    const marina = await store.families.getChild('fam-silva', 'marina');
    expect(marina?.accessibilityPrefs.highContrast).toBe(true);
  });
});
