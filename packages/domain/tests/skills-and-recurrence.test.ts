import { describe, expect, it } from 'vitest';
import {
  applyTaskCompletionToSkill,
  applyTemplateUpdateToFuturePendingInstances,
  createInitialSkillProgress,
  DAILY_SKILL_XP_CAP,
  materializeTasksForDate,
  resolveSkillStage,
  shouldTemplateRunOnDate,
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
    steps: [{ id: 's1', title: 'Separar livros', order: 0 }],
    recurrence: {
      frequency: 'WEEKLY',
      daysOfWeek: [1, 2, 3, 4, 5], // Mon-Fri
      startDate: '2026-12-07',
    },
    period: 'NIGHT',
    scheduledTime: '19:00',
    timerMinutes: 15,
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
  it('supports ONCE, DAILY, WEEKLY, active flag, and startDate/endDate bounds', () => {
    const onceTpl = makeTemplate({
      id: 'tpl-once',
      recurrence: { frequency: 'ONCE', startDate: '2026-12-08' },
    });
    expect(shouldTemplateRunOnDate(onceTpl, '2026-12-07')).toBe(false);
    expect(shouldTemplateRunOnDate(onceTpl, '2026-12-08')).toBe(true);
    expect(shouldTemplateRunOnDate(onceTpl, '2026-12-09')).toBe(false);

    const dailyTpl = makeTemplate({
      id: 'tpl-daily',
      recurrence: { frequency: 'DAILY', startDate: '2026-12-08', endDate: '2026-12-10' },
    });
    expect(shouldTemplateRunOnDate(dailyTpl, '2026-12-07')).toBe(false);
    expect(shouldTemplateRunOnDate(dailyTpl, '2026-12-08')).toBe(true);
    expect(shouldTemplateRunOnDate(dailyTpl, '2026-12-10')).toBe(true);
    expect(shouldTemplateRunOnDate(dailyTpl, '2026-12-11')).toBe(false);

    const inactiveTpl = makeTemplate({ active: false });
    expect(shouldTemplateRunOnDate(inactiveTpl, '2026-12-08')).toBe(false);
  });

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
    expect(tuesdayTasks[0]?.steps[0]?.completed).toBe(false);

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

  it('propagates template edits only to future PENDING instances, preserving past and in-progress history', () => {
    const baseTemplate = makeTemplate();
    const pastPending: TaskInstance = materializeTasksForDate(
      [baseTemplate],
      [],
      '2026-12-07',
      '2026-12-07T08:00:00.000Z',
    )[0]!;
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
      title: 'Organizar mochila e uniforme',
      scheduledTime: undefined,
      timerMinutes: undefined,
      points: 25,
    };

    const updates = applyTemplateUpdateToFuturePendingInstances(
      editedTemplate,
      [pastPending, pastCompleted, todayInProgress, futurePending],
      '2026-12-09',
      '2026-12-09T18:00:00.000Z',
    );

    expect(updates).toHaveLength(1);
    expect(updates[0]?.id).toBe(futurePending.id);
    expect(updates[0]?.title).toBe('Organizar mochila e uniforme');
    expect(updates[0]?.scheduledTime).toBeUndefined();
    expect(updates[0]?.timerMinutes).toBeUndefined();
    expect(updates[0]?.points).toBe(25);
  });
});

describe('Skills Evolution Engine (Scenario D)', () => {
  it('resolves all four skill stages accurately', () => {
    expect(resolveSkillStage(0)).toBe('SEED');
    expect(resolveSkillStage(29)).toBe('SEED');
    expect(resolveSkillStage(30)).toBe('SPROUT');
    expect(resolveSkillStage(79)).toBe('SPROUT');
    expect(resolveSkillStage(80)).toBe('TREE');
    expect(resolveSkillStage(159)).toBe('TREE');
    expect(resolveSkillStage(160)).toBe('GUARDIAN');
  });

  it('caps same-day XP to prevent trivial-task farming and evolves across distinct days through GUARDIAN', () => {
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
    expect(first.unlockedAchievements.map((a) => a.code)).toEqual(['FIRST_STEP']);

    // Day 1: 30 more trivial tasks on the SAME day grant 0 extra XP and never duplicate unlocked achievements
    progress = first.progress;
    const unlockedCodes = new Set(first.unlockedAchievements.map((a) => a.code));
    for (let i = 0; i < 30; i += 1) {
      const sameDay = applyTaskCompletionToSkill(progress, {
        completedDate: '2026-12-08',
        hadHelpRequest: false,
        nowIso: '2026-12-08T20:00:00.000Z',
        existingAchievementCodes: unlockedCodes,
      });
      expect(sameDay.xpGranted).toBe(0);
      for (const achievement of sameDay.unlockedAchievements) {
        expect(unlockedCodes.has(achievement.code)).toBe(false);
        unlockedCodes.add(achievement.code);
      }
      progress = sameDay.progress;
    }
    expect(progress.xp).toBe(20);
    expect(unlockedCodes.has('AUTONOMOUS_HERO')).toBe(true);

    // Days 2..5: Distinct days unlock SPROUT, TREE, CONSISTENT_WEEK
    for (let day = 9; day <= 12; day += 1) {
      const outcome = applyTaskCompletionToSkill(progress, {
        completedDate: `2026-12-${String(day).padStart(2, '0')}`,
        hadHelpRequest: false,
        nowIso: `2026-12-${String(day).padStart(2, '0')}T19:00:00.000Z`,
        existingAchievementCodes: unlockedCodes,
      });
      outcome.unlockedAchievements.forEach((a) => unlockedCodes.add(a.code));
      progress = outcome.progress;
    }
    expect(progress.xp).toBe(100);
    expect(progress.stage).toBe('TREE');
    expect(unlockedCodes.has('CONSISTENT_WEEK')).toBe(true);

    // Reaching 10 autonomous completions across distinct days reaches GUARDIAN and AUTONOMOUS_HERO
    for (let day = 13; day <= 17; day += 1) {
      const outcome = applyTaskCompletionToSkill(progress, {
        completedDate: `2026-12-${String(day).padStart(2, '0')}`,
        hadHelpRequest: false,
        nowIso: `2026-12-${String(day).padStart(2, '0')}T19:00:00.000Z`,
        existingAchievementCodes: unlockedCodes,
      });
      outcome.unlockedAchievements.forEach((a) => unlockedCodes.add(a.code));
      progress = outcome.progress;
    }
    expect(progress.stage).toBe('GUARDIAN');
    expect(unlockedCodes.has('AUTONOMOUS_HERO')).toBe(true);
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
