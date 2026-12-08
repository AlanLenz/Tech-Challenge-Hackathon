import { describe, expect, it } from 'vitest';
import {
  applyTaskCompletionToSkill,
  applyTemplateUpdateToFuturePendingInstances,
  createInitialSkillProgress,
  DAILY_SKILL_XP_CAP,
  materializeTasksForDate,
  type TaskInstance,
  type TaskTemplate,
} from '../src/index.js';

function makeTemplate(overrides: Partial<TaskTemplate> = {}): TaskTemplate {
  return {
    id: 'tpl-org',
    familyId: 'fam-1',
    childId: 'marina',
    title: 'Organizar mochila',
    icon: 'backpack',
    skillCategory: 'ORGANIZATION',
    steps: [],
    recurrence: {
      frequency: 'WEEKLY',
      daysOfWeek: [1, 2, 3, 4, 5], // Mon-Fri
      startDate: '2026-12-07',
    },
    period: 'NIGHT',
    scheduledTime: '19:00',
    confirmationLevel: 'GUARDIAN_REQUIRED',
    points: 15,
    choiceMode: 'NONE',
    active: true,
    createdBy: 'ana-uid',
    createdAt: '2026-12-07T10:00:00.000Z',
    updatedAt: '2026-12-07T10:00:00.000Z',
    ...overrides,
  };
}

describe('Recurrence and Template Evolution (Scenario A)', () => {
  it('materializes instances only on matching recurrence days without duplicating existing ones', () => {
    const template = makeTemplate();
    // 2026-12-08 is Tuesday (2), 2026-12-12 is Saturday (6)
    const tuesdayTasks = materializeTasksForDate(
      [template],
      [],
      '2026-12-08',
      '2026-12-08T08:00:00.000Z',
    );
    expect(tuesdayTasks).toHaveLength(1);
    expect(tuesdayTasks[0]?.id).toBe('tpl-org_2026-12-08');

    const duplicateAttempt = materializeTasksForDate(
      [template],
      tuesdayTasks,
      '2026-12-08',
      '2026-12-08T09:00:00.000Z',
    );
    expect(duplicateAttempt).toHaveLength(0);

    const saturdayTasks = materializeTasksForDate(
      [template],
      [],
      '2026-12-12',
      '2026-12-12T08:00:00.000Z',
    );
    expect(saturdayTasks).toHaveLength(0);
  });

  it('propagates template edits only to future PENDING instances, preserving past and completed history', () => {
    const baseTemplate = makeTemplate();
    const pastCompleted: TaskInstance = {
      ...materializeTasksForDate([baseTemplate], [], '2026-12-08', '2026-12-08T08:00:00.000Z')[0]!,
      status: 'COMPLETED',
    };
    const todayInProgress: TaskInstance = {
      ...materializeTasksForDate([baseTemplate], [], '2026-12-09', '2026-12-09T08:00:00.000Z')[0]!,
      status: 'IN_PROGRESS',
    };
    const futurePending: TaskInstance = materializeTasksForDate(
      [baseTemplate],
      [],
      '2026-12-10',
      '2026-12-10T08:00:00.000Z',
    )[0]!;

    const editedTemplate: TaskTemplate = {
      ...baseTemplate,
      scheduledTime: '20:00',
      points: 25,
    };

    const updates = applyTemplateUpdateToFuturePendingInstances(
      editedTemplate,
      [pastCompleted, todayInProgress, futurePending],
      '2026-12-09',
      '2026-12-09T18:00:00.000Z',
    );

    expect(updates).toHaveLength(1);
    expect(updates[0]?.id).toBe(futurePending.id);
    expect(updates[0]?.scheduledTime).toBe('20:00');
    expect(updates[0]?.points).toBe(25);
  });
});

describe('Skills Evolution Engine (Scenario D)', () => {
  it('caps same-day XP to prevent trivial-task farming and evolves across distinct days', () => {
    let progress = createInitialSkillProgress(
      'fam-1',
      'marina',
      'ORGANIZATION',
      '2026-12-08T08:00:00.000Z',
    );

    // Day 1: First completion gets BASE(10) + AUTONOMY(4) + NEW_DAY(8) = 22 -> capped at 20
    const first = applyTaskCompletionToSkill(progress, {
      completedDate: '2026-12-08',
      hadHelpRequest: false,
      nowIso: '2026-12-08T19:00:00.000Z',
    });
    expect(first.xpGranted).toBe(DAILY_SKILL_XP_CAP);
    expect(first.progress.xp).toBe(20);
    expect(first.progress.stage).toBe('SEED');

    // Day 1: 30 more trivial tasks on the SAME day grant 0 extra XP
    progress = first.progress;
    for (let i = 0; i < 30; i += 1) {
      const sameDay = applyTaskCompletionToSkill(progress, {
        completedDate: '2026-12-08',
        hadHelpRequest: false,
        nowIso: '2026-12-08T20:00:00.000Z',
      });
      expect(sameDay.xpGranted).toBe(0);
      progress = sameDay.progress;
    }
    expect(progress.xp).toBe(20);

    // Day 2: Distinct day grants XP again and crosses SPROUT (>= 30)
    const day2 = applyTaskCompletionToSkill(progress, {
      completedDate: '2026-12-09',
      hadHelpRequest: false,
      nowIso: '2026-12-09T19:00:00.000Z',
    });
    expect(day2.xpGranted).toBe(20);
    expect(day2.progress.xp).toBe(40);
    expect(day2.progress.stage).toBe('SPROUT');
  });

  it('never regresses skill when child asked for help and unlocks Comunicador Corajoso', () => {
    const initial = createInitialSkillProgress(
      'fam-1',
      'lucas',
      'STUDIES',
      '2026-12-08T08:00:00.000Z',
    );
    const outcome = applyTaskCompletionToSkill(initial, {
      completedDate: '2026-12-08',
      hadHelpRequest: true,
      nowIso: '2026-12-08T16:00:00.000Z',
    });

    expect(outcome.xpGranted).toBe(18); // BASE(10) + NEW_DAY(8)
    expect(outcome.progress.helpAssistedCompletions).toBe(1);
    expect(outcome.unlockedAchievements.map((a) => a.code)).toContain('BRAVE_COMMUNICATOR');
  });
});
