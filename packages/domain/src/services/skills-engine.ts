import type {
  Achievement,
  SkillCategory,
  SkillProgress,
  SkillStage,
} from '../entities/gamification.js';

export const DAILY_SKILL_XP_CAP = 20;
export const BASE_SKILL_XP = 10;
export const AUTONOMY_BONUS_XP = 4;
export const DISTINCT_DAY_CONSISTENCY_BONUS_XP = 8;

export function resolveSkillStage(xp: number): SkillStage {
  if (xp >= 160) return 'GUARDIAN';
  if (xp >= 80) return 'TREE';
  if (xp >= 30) return 'SPROUT';
  return 'SEED';
}

export function createInitialSkillProgress(
  familyId: string,
  childId: string,
  category: SkillCategory,
  nowIso: string,
): SkillProgress {
  return {
    id: `${childId}_${category}`,
    familyId,
    childId,
    category,
    xp: 0,
    stage: 'SEED',
    distinctActiveDays: [],
    dailyXpMap: {},
    autonomousCompletions: 0,
    helpAssistedCompletions: 0,
    updatedAt: nowIso,
  };
}

export interface SkillCompletionOutcome {
  progress: SkillProgress;
  xpGranted: number;
  unlockedAchievements: Achievement[];
}

/**
 * Scenario D: Skill evolution is decoupled from points currency.
 * - Caps daily XP per skill at DAILY_SKILL_XP_CAP to prevent farming 30 trivial tasks in 1 day.
 * - Rewards distinct-day consistency and autonomy.
 * - Asking for help NEVER regresses skill XP and unlocks "Comunicador Corajoso".
 */
export function applyTaskCompletionToSkill(
  current: SkillProgress,
  params: {
    completedDate: string;
    hadHelpRequest: boolean;
    nowIso: string;
    existingAchievementCodes?: ReadonlySet<string>;
  },
): SkillCompletionOutcome {
  const { completedDate, hadHelpRequest, nowIso, existingAchievementCodes = new Set() } = params;
  const isNewDay = !current.distinctActiveDays.includes(completedDate);
  const usedToday = current.dailyXpMap[completedDate] ?? 0;
  const remainingToday = Math.max(0, DAILY_SKILL_XP_CAP - usedToday);

  const rawGain =
    BASE_SKILL_XP +
    (hadHelpRequest ? 0 : AUTONOMY_BONUS_XP) +
    (isNewDay ? DISTINCT_DAY_CONSISTENCY_BONUS_XP : 0);

  const xpGranted = Math.min(rawGain, remainingToday);
  const nextXp = current.xp + xpGranted;
  const nextDistinctDays = isNewDay
    ? [...current.distinctActiveDays, completedDate]
    : current.distinctActiveDays;
  const nextDailyMap = {
    ...current.dailyXpMap,
    [completedDate]: usedToday + xpGranted,
  };

  const nextAutonomous = current.autonomousCompletions + (hadHelpRequest ? 0 : 1);
  const nextHelpAssisted = current.helpAssistedCompletions + (hadHelpRequest ? 1 : 0);

  const nextProgress: SkillProgress = {
    ...current,
    xp: nextXp,
    stage: resolveSkillStage(nextXp),
    distinctActiveDays: nextDistinctDays,
    dailyXpMap: nextDailyMap,
    autonomousCompletions: nextAutonomous,
    helpAssistedCompletions: nextHelpAssisted,
    updatedAt: nowIso,
  };

  const unlockedAchievements: Achievement[] = [];

  if (!existingAchievementCodes.has('FIRST_STEP')) {
    unlockedAchievements.push({
      code: 'FIRST_STEP',
      title: 'Primeiro Passo',
      description: 'Concluiu sua primeira atividade de rotina com dedicação.',
      unlockedAt: nowIso,
    });
  }

  if (hadHelpRequest && !existingAchievementCodes.has('BRAVE_COMMUNICATOR')) {
    unlockedAchievements.push({
      code: 'BRAVE_COMMUNICATOR',
      title: 'Comunicador Corajoso',
      description: 'Pediu ajuda quando precisou e seguiu em frente sem desistir.',
      unlockedAt: nowIso,
    });
  }

  if (nextDistinctDays.length >= 5 && !existingAchievementCodes.has('CONSISTENT_WEEK')) {
    unlockedAchievements.push({
      code: 'CONSISTENT_WEEK',
      title: 'Constância em Ação',
      description: 'Praticou esta habilidade em 5 dias distintos.',
      unlockedAt: nowIso,
    });
  }

  if (nextAutonomous >= 10 && !existingAchievementCodes.has('AUTONOMOUS_HERO')) {
    unlockedAchievements.push({
      code: 'AUTONOMOUS_HERO',
      title: 'Autonomia Brilhante',
      description: 'Concluiu 10 atividades com autonomia nesta habilidade.',
      unlockedAt: nowIso,
    });
  }

  return {
    progress: nextProgress,
    xpGranted,
    unlockedAchievements,
  };
}
