import {
  type Achievement,
  applyTaskCompletionToSkill,
  createInitialSkillProgress,
  type PointLedgerEntry,
  type SkillProgress,
  type TaskInstance,
  type UnitOfWorkRepositories,
} from '@parenting-tools/domain';

export interface CreditOutcome {
  ledgerCredited: boolean;
  xpGranted: number;
  unlockedAchievementCodes: string[];
}

export interface PreparedCompletionRewards {
  alreadyCredited: boolean;
  ledgerEntry: PointLedgerEntry;
  nextSkillProgress?: SkillProgress;
  unlockedAchievements: Achievement[];
  xpGranted: number;
}

/**
 * Phase 1 (READS ONLY): Must be executed before any writes inside a Firestore transaction.
 */
export async function prepareCompletionRewards(
  repos: UnitOfWorkRepositories,
  task: TaskInstance,
  actorUid: string,
  nowIso: string,
): Promise<PreparedCompletionRewards> {
  const entryId = `task_${task.id}`;
  const [existingEntry, existingSkill, existingAchievements] = await Promise.all([
    repos.gamification.getLedgerEntry(task.familyId, entryId),
    repos.gamification.getSkillProgress(task.familyId, task.childId, task.skillCategory),
    repos.gamification.listAchievements(task.familyId, task.childId),
  ]);

  const ledgerEntry: PointLedgerEntry = {
    id: entryId,
    familyId: task.familyId,
    childId: task.childId,
    type: 'TASK_CREDIT',
    amount: task.points,
    reason: `Tarefa concluída: ${task.title}`,
    referenceId: task.id,
    createdBy: actorUid,
    createdAt: nowIso,
  };

  if (existingEntry) {
    return {
      alreadyCredited: true,
      ledgerEntry,
      unlockedAchievements: [],
      xpGranted: 0,
    };
  }

  const baseSkill =
    existingSkill ??
    createInitialSkillProgress(task.familyId, task.childId, task.skillCategory, nowIso);
  const existingCodes = new Set(existingAchievements.map((a) => a.code));

  const skillOutcome = applyTaskCompletionToSkill(baseSkill, {
    completedDate: task.scheduledDate,
    hadHelpRequest: task.hadHelpRequest,
    nowIso,
    existingAchievementCodes: existingCodes,
  });

  return {
    alreadyCredited: false,
    ledgerEntry,
    nextSkillProgress: skillOutcome.progress,
    unlockedAchievements: skillOutcome.unlockedAchievements,
    xpGranted: skillOutcome.xpGranted,
  };
}

/**
 * Phase 2 (WRITES ONLY): Commits prepared ledger, skill, and achievements.
 */
export async function commitCompletionRewards(
  repos: UnitOfWorkRepositories,
  task: TaskInstance,
  prepared: PreparedCompletionRewards,
): Promise<CreditOutcome> {
  if (prepared.alreadyCredited) {
    return { ledgerCredited: false, xpGranted: 0, unlockedAchievementCodes: [] };
  }

  await repos.gamification.saveLedgerEntry(prepared.ledgerEntry);
  if (prepared.nextSkillProgress) {
    await repos.gamification.upsertSkillProgress(prepared.nextSkillProgress);
  }
  if (prepared.unlockedAchievements.length > 0) {
    await repos.gamification.saveAchievements(
      task.familyId,
      task.childId,
      prepared.unlockedAchievements,
    );
  }

  return {
    ledgerCredited: true,
    xpGranted: prepared.xpGranted,
    unlockedAchievementCodes: prepared.unlockedAchievements.map((a) => a.code),
  };
}
