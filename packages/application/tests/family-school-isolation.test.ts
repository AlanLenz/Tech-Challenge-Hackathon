import { describe, expect, it } from 'vitest';
import {
  EntityNotFoundError,
  InMemoryStore,
  UnauthorizedActorError,
  ValidationError,
} from '@parenting-tools/domain';
import {
  acceptGuardianInvite,
  completeTask,
  createFamily,
  deleteSchoolEvent,
  getWeeklyOrDailyTimeline,
  inviteGuardian,
  materializeDailyTasks,
  requestRedemption,
  startOrResumeTask,
  updateChildAccessibilityPrefs,
  upsertChildProfile,
  upsertReward,
  upsertSchoolEvent,
  upsertTaskTemplate,
} from '../src/index.js';

describe('Family Invites, School Agenda & Cross-Family/Child Isolation', () => {
  it('validates family creation, child profile age/name, and invite lifecycle errors', async () => {
    const store = new InMemoryStore();

    await expect(
      createFamily(store, {
        familyId: 'fam-1',
        familyName: '   ',
        ownerUid: 'ana-uid',
        ownerName: 'Ana',
        ownerEmail: 'ana@test.dev',
        nowIso: '2026-12-08T08:00:00.000Z',
      }),
    ).rejects.toThrow(ValidationError);

    await createFamily(store, {
      familyId: 'fam-1',
      familyName: 'Família Silva',
      ownerUid: 'ana-uid',
      ownerName: 'Ana',
      ownerEmail: 'ana@test.dev',
      nowIso: '2026-12-08T08:00:00.000Z',
    });

    await expect(
      upsertChildProfile(store, {
        familyId: 'fam-1',
        actorUid: 'ana-uid',
        childId: 'c1',
        name: 'Bebê',
        age: 2,
        avatarIcon: 'star',
        pinHash: '1234',
        nowIso: '2026-12-08T08:05:00.000Z',
      }),
    ).rejects.toThrow(ValidationError);

    await inviteGuardian(store, {
      familyId: 'fam-1',
      actorUid: 'ana-uid',
      inviteId: 'inv-expired',
      code: 'EXP123',
      expiresAt: '2026-12-08T09:00:00.000Z',
      nowIso: '2026-12-08T08:00:00.000Z',
    });

    await expect(
      acceptGuardianInvite(store, {
        familyId: 'fam-1',
        code: 'EXP123',
        uid: 'bruno-uid',
        displayName: 'Bruno',
        email: 'bruno@test.dev',
        nowIso: '2026-12-08T10:00:00.000Z',
      }),
    ).rejects.toThrow(ValidationError);

    await expect(
      acceptGuardianInvite(store, {
        familyId: 'fam-1',
        code: 'NOPE',
        uid: 'bruno-uid',
        displayName: 'Bruno',
        email: 'bruno@test.dev',
        nowIso: '2026-12-08T10:00:00.000Z',
      }),
    ).rejects.toThrow(EntityNotFoundError);
  });

  it('manages school events and weekly timeline, blocking cross-family and cross-child access', async () => {
    const store = new InMemoryStore();

    await createFamily(store, {
      familyId: 'fam-a',
      familyName: 'Família A',
      ownerUid: 'ana-a',
      ownerName: 'Ana A',
      ownerEmail: 'ana@a.dev',
      nowIso: '2026-12-08T08:00:00.000Z',
    });
    await createFamily(store, {
      familyId: 'fam-b',
      familyName: 'Família B',
      ownerUid: 'carlos-b',
      ownerName: 'Carlos B',
      ownerEmail: 'carlos@b.dev',
      nowIso: '2026-12-08T08:00:00.000Z',
    });

    await upsertChildProfile(store, {
      familyId: 'fam-a',
      actorUid: 'ana-a',
      childId: 'lucas',
      authUid: 'lucas-uid',
      name: 'Lucas',
      age: 7,
      avatarIcon: 'dino',
      pinHash: '1234',
      nowIso: '2026-12-08T08:05:00.000Z',
    });
    await upsertChildProfile(store, {
      familyId: 'fam-a',
      actorUid: 'ana-a',
      childId: 'marina',
      authUid: 'marina-uid',
      name: 'Marina',
      age: 13,
      avatarIcon: 'planet',
      pinHash: '5678',
      nowIso: '2026-12-08T08:06:00.000Z',
    });

    await upsertTaskTemplate(store, 'ana-a', {
      id: 'tpl-a',
      familyId: 'fam-a',
      childId: 'lucas',
      title: 'Arrumar cama',
      icon: 'bed',
      skillCategory: 'SELF_CARE',
      steps: [],
      recurrence: { frequency: 'ONCE', startDate: '2026-12-08' },
      period: 'MORNING',
      confirmationLevel: 'AUTO',
      points: 20,
      choiceMode: 'NONE',
      active: true,
      createdBy: 'ana-a',
      createdAt: '2026-12-08T08:10:00.000Z',
      updatedAt: '2026-12-08T08:10:00.000Z',
    });
    await materializeDailyTasks(store, {
      familyId: 'fam-a',
      childId: 'lucas',
      dateStr: '2026-12-08',
      nowIso: '2026-12-08T08:15:00.000Z',
    });

    // School events CRUD + timeline
    await upsertSchoolEvent(store, 'ana-a', {
      id: 'ev-1',
      familyId: 'fam-a',
      childId: 'lucas',
      title: 'Prova de Ciências',
      type: 'EXAM',
      date: '2026-12-10',
      subject: 'Ciências',
      createdBy: 'ana-a',
      createdAt: '2026-12-08T08:20:00.000Z',
      updatedAt: '2026-12-08T08:20:00.000Z',
    });

    const timeline = await getWeeklyOrDailyTimeline(store, {
      familyId: 'fam-a',
      actorUid: 'ana-a',
      startDate: '2026-12-08',
      endDate: '2026-12-14',
      childId: 'lucas',
    });
    expect(timeline.tasks).toHaveLength(1);
    expect(timeline.schoolEvents.map((e) => e.id)).toEqual(['ev-1']);

    await deleteSchoolEvent(store, {
      familyId: 'fam-a',
      actorUid: 'ana-a',
      eventId: 'ev-1',
    });
    const afterDelete = await getWeeklyOrDailyTimeline(store, {
      familyId: 'fam-a',
      actorUid: 'ana-a',
      startDate: '2026-12-08',
      endDate: '2026-12-14',
    });
    expect(afterDelete.schoolEvents).toHaveLength(0);

    // Cross-family isolation: Carlos from Family B cannot read or mutate Family A
    await expect(
      getWeeklyOrDailyTimeline(store, {
        familyId: 'fam-a',
        actorUid: 'carlos-b',
        startDate: '2026-12-08',
        endDate: '2026-12-14',
      }),
    ).rejects.toThrow(UnauthorizedActorError);

    await expect(
      upsertReward(store, 'carlos-b', {
        id: 'rew-hack',
        familyId: 'fam-a',
        title: 'Hack',
        icon: 'star',
        costPoints: 1,
        active: true,
        createdBy: 'carlos-b',
        createdAt: '2026-12-08T08:30:00.000Z',
        updatedAt: '2026-12-08T08:30:00.000Z',
      }),
    ).rejects.toThrow(UnauthorizedActorError);

    // Cross-child isolation inside same family: Marina cannot operate on Lucas's tasks, prefs or redemptions
    await expect(
      startOrResumeTask(store, {
        familyId: 'fam-a',
        actorUid: 'marina-uid',
        instanceId: 'tpl-a_2026-12-08',
        nowIso: '2026-12-08T09:00:00.000Z',
      }),
    ).rejects.toThrow(UnauthorizedActorError);

    await expect(
      updateChildAccessibilityPrefs(store, {
        familyId: 'fam-a',
        actorUid: 'marina-uid',
        childId: 'lucas',
        prefs: { simpleMode: false },
        nowIso: '2026-12-08T09:00:00.000Z',
      }),
    ).rejects.toThrow(ValidationError);

    await startOrResumeTask(store, {
      familyId: 'fam-a',
      actorUid: 'lucas-uid',
      instanceId: 'tpl-a_2026-12-08',
      nowIso: '2026-12-08T09:05:00.000Z',
    });
    await completeTask(store, {
      familyId: 'fam-a',
      actorUid: 'lucas-uid',
      instanceId: 'tpl-a_2026-12-08',
      nowIso: '2026-12-08T09:10:00.000Z',
    });
    await upsertReward(store, 'ana-a', {
      id: 'rew-1',
      familyId: 'fam-a',
      title: 'Adesivo',
      icon: 'star',
      costPoints: 10,
      active: true,
      createdBy: 'ana-a',
      createdAt: '2026-12-08T09:10:00.000Z',
      updatedAt: '2026-12-08T09:10:00.000Z',
    });

    await expect(
      requestRedemption(store, {
        familyId: 'fam-a',
        actorUid: 'marina-uid',
        childId: 'lucas',
        rewardId: 'rew-1',
        redemptionId: 'red-hack',
        idempotencyKey: 'idem-hack',
        nowIso: '2026-12-08T09:15:00.000Z',
      }),
    ).rejects.toThrow(UnauthorizedActorError);
  });
});
