import {
  applyTemplateUpdateToFuturePendingInstances,
  calculateChildBalance,
  type DayPeriod,
  EntityNotFoundError,
  type HelpRequestTag,
  InvalidStateTransitionError,
  materializeTasksForDate,
  type PointLedgerEntry,
  type Redemption,
  selectPendingRedemptionsToHold,
  type TaskInstance,
  type TaskTemplate,
  type TransactionRunner,
  transitionTask,
  UnauthorizedActorError,
  ValidationError,
} from '@parenting-tools/domain';
import { requireFamilyMember } from '../helpers/authorization.js';
import {
  commitCompletionRewards,
  prepareCompletionRewards,
} from '../helpers/credit-task-completion.js';

export async function upsertTaskTemplate(
  tx: TransactionRunner,
  actorUid: string,
  template: TaskTemplate,
): Promise<TaskTemplate> {
  if (template.points < 0) {
    throw new ValidationError('Task points cannot be negative.');
  }

  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, template.familyId, actorUid, ['GUARDIAN']);
    await repos.tasks.upsertTemplate(template);
    return template;
  });
}

/**
 * Scenario A: Updates a TaskTemplate and propagates edits ONLY to future PENDING instances
 * (scheduledDate >= fromDateStr), preserving 100% of past/in-progress/completed history.
 */
export async function updateTaskTemplate(
  tx: TransactionRunner,
  params: {
    actorUid: string;
    template: TaskTemplate;
    fromDateStr: string;
    nowIso: string;
  },
): Promise<{ template: TaskTemplate; updatedFutureInstances: TaskInstance[] }> {
  if (params.template.points < 0) {
    throw new ValidationError('Task points cannot be negative.');
  }

  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.template.familyId, params.actorUid, ['GUARDIAN']);

    await repos.tasks.upsertTemplate(params.template);
    const allInstances = await repos.tasks.listInstancesByTemplate(
      params.template.familyId,
      params.template.id,
    );

    const updatedFuture = applyTemplateUpdateToFuturePendingInstances(
      params.template,
      allInstances,
      params.fromDateStr,
      params.nowIso,
    );

    if (updatedFuture.length > 0) {
      await repos.tasks.saveInstances(updatedFuture);
    }

    return { template: params.template, updatedFutureInstances: updatedFuture };
  });
}

export async function materializeDailyTasks(
  tx: TransactionRunner,
  params: {
    familyId: string;
    childId: string;
    dateStr: string;
    nowIso: string;
  },
): Promise<TaskInstance[]> {
  return tx.runInTransaction(async (repos) => {
    const templates = await repos.tasks.listTemplatesByChild(params.familyId, params.childId);
    const existing = await repos.tasks.listInstancesByChildAndDate(
      params.familyId,
      params.childId,
      params.dateStr,
    );

    const created = materializeTasksForDate(templates, existing, params.dateStr, params.nowIso);
    if (created.length > 0) {
      await repos.tasks.saveInstances(created);
    }

    return [...existing, ...created].sort((a, b) => a.orderIndex - b.orderIndex);
  });
}

/**
 * Scenario A ("Eu escolho" — 1 of 3 block): Child selects one task from a PICK_ONE_OF_THREE group;
 * the remaining two PENDING siblings transition to SKIPPED_BY_CHOICE without penalty.
 */
export async function chooseTaskOption(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    chosenInstanceId: string;
    startImmediately?: boolean;
    nowIso: string;
  },
): Promise<{ chosen: TaskInstance; skipped: TaskInstance[] }> {
  return tx.runInTransaction(async (repos) => {
    const member = await requireFamilyMember(repos, params.familyId, params.actorUid, ['CHILD']);
    const chosen = await repos.tasks.getInstance(params.familyId, params.chosenInstanceId);
    if (!chosen) {
      throw new EntityNotFoundError('TaskInstance', params.chosenInstanceId);
    }
    if (member.childId && member.childId !== chosen.childId) {
      throw new UnauthorizedActorError('Cannot select task option for another child.');
    }
    if (chosen.choiceMode !== 'PICK_ONE_OF_THREE' || !chosen.choiceGroupId) {
      throw new ValidationError('Task does not belong to a PICK_ONE_OF_THREE choice block.');
    }
    if (chosen.status !== 'PENDING') {
      throw new InvalidStateTransitionError(
        chosen.status,
        'IN_PROGRESS',
        'Only PENDING tasks can be selected from a choice block.',
      );
    }

    const dayTasks = await repos.tasks.listInstancesByChildAndDate(
      params.familyId,
      chosen.childId,
      chosen.scheduledDate,
    );
    const siblings = dayTasks.filter(
      (t) =>
        t.id !== chosen.id && t.choiceGroupId === chosen.choiceGroupId && t.status === 'PENDING',
    );

    const skipped: TaskInstance[] = [];
    for (const sibling of siblings) {
      const result = transitionTask(sibling, {
        type: 'SKIP_BY_CHOICE',
        actorRole: 'CHILD',
        nowIso: params.nowIso,
      });
      skipped.push(result.task);
    }

    const finalChosen = params.startImmediately
      ? transitionTask(chosen, {
          type: 'START',
          actorRole: 'CHILD',
          nowIso: params.nowIso,
        }).task
      : chosen;

    await repos.tasks.saveInstances([finalChosen, ...skipped]);
    return { chosen: finalChosen, skipped };
  });
}

/**
 * Scenario A ("Eu escolho" — free ordering in shift): Reorders tasks within a child's day
 * while preserving the relative order slots of tasks in other shifts.
 */
export async function reorderShiftTasks(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    childId: string;
    scheduledDate: string;
    orderedInstanceIds: readonly string[];
    period?: DayPeriod;
    nowIso: string;
  },
): Promise<TaskInstance[]> {
  if (new Set(params.orderedInstanceIds).size !== params.orderedInstanceIds.length) {
    throw new ValidationError('orderedInstanceIds must not contain duplicates.');
  }

  return tx.runInTransaction(async (repos) => {
    const member = await requireFamilyMember(repos, params.familyId, params.actorUid);
    if (member.role === 'CHILD' && member.childId && member.childId !== params.childId) {
      throw new UnauthorizedActorError('Cannot reorder tasks for another child.');
    }

    const dayTasks = (
      await repos.tasks.listInstancesByChildAndDate(
        params.familyId,
        params.childId,
        params.scheduledDate,
      )
    ).sort((a, b) => a.orderIndex - b.orderIndex);

    if (params.orderedInstanceIds.length === 0) {
      return dayTasks;
    }

    const byId = new Map(dayTasks.map((task) => [task.id, task]));
    for (const id of params.orderedInstanceIds) {
      const task = byId.get(id);
      if (!task) {
        throw new EntityNotFoundError('TaskInstance', id);
      }
      if (params.period && task.period !== params.period) {
        throw new ValidationError(`Task ${id} does not belong to period ${params.period}.`);
      }
    }

    const targetIds = new Set(params.orderedInstanceIds);
    const availableSlots = dayTasks
      .map((task, idx) => ({ task, slot: idx }))
      .filter(({ task }) => targetIds.has(task.id))
      .map(({ slot }) => slot);

    const nextOrderById = new Map<string, number>();
    params.orderedInstanceIds.forEach((id, idx) => {
      nextOrderById.set(id, availableSlots[idx]!);
    });

    const updated = dayTasks.map((task, idx) => {
      const nextOrder = nextOrderById.get(task.id);
      if (nextOrder !== undefined) {
        return { ...task, orderIndex: nextOrder, updatedAt: params.nowIso };
      }
      if (task.orderIndex !== idx) {
        return { ...task, orderIndex: idx, updatedAt: params.nowIso };
      }
      return task;
    });

    await repos.tasks.saveInstances(updated);
    return updated.sort((a, b) => a.orderIndex - b.orderIndex);
  });
}

async function getAuthorizedTask(
  repos: Parameters<Parameters<TransactionRunner['runInTransaction']>[0]>[0],
  familyId: string,
  actorUid: string,
  instanceId: string,
) {
  const member = await requireFamilyMember(repos, familyId, actorUid);
  const task = await repos.tasks.getInstance(familyId, instanceId);
  if (!task) {
    throw new EntityNotFoundError('TaskInstance', instanceId);
  }
  if (member.role === 'CHILD' && member.childId && member.childId !== task.childId) {
    throw new UnauthorizedActorError('Child cannot operate on another child task.');
  }
  return { member, task };
}

export async function startOrResumeTask(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string; instanceId: string; nowIso: string },
): Promise<TaskInstance> {
  return tx.runInTransaction(async (repos) => {
    const { member, task } = await getAuthorizedTask(
      repos,
      params.familyId,
      params.actorUid,
      params.instanceId,
    );

    const commandType = task.status === 'PENDING' ? 'START' : 'RESUME';
    const result = transitionTask(task, {
      type: commandType,
      actorRole: member.role,
      nowIso: params.nowIso,
    });
    await repos.tasks.upsertInstance(result.task);
    return result.task;
  });
}

export async function pauseTask(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string; instanceId: string; nowIso: string },
): Promise<TaskInstance> {
  return tx.runInTransaction(async (repos) => {
    const { member, task } = await getAuthorizedTask(
      repos,
      params.familyId,
      params.actorUid,
      params.instanceId,
    );

    const result = transitionTask(task, {
      type: 'PAUSE',
      actorRole: member.role,
      nowIso: params.nowIso,
    });
    await repos.tasks.upsertInstance(result.task);
    return result.task;
  });
}

export async function toggleTaskStep(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    instanceId: string;
    stepId: string;
    completed?: boolean;
    nowIso: string;
  },
): Promise<TaskInstance> {
  return tx.runInTransaction(async (repos) => {
    const { member, task } = await getAuthorizedTask(
      repos,
      params.familyId,
      params.actorUid,
      params.instanceId,
    );

    const result = transitionTask(task, {
      type: 'TOGGLE_STEP',
      actorRole: member.role,
      stepId: params.stepId,
      ...(params.completed !== undefined ? { completed: params.completed } : {}),
      nowIso: params.nowIso,
    });
    await repos.tasks.upsertInstance(result.task);
    return result.task;
  });
}

/**
 * Expires past PENDING occurrences strictly before `beforeDateStr` without deducting points.
 */
export async function expirePendingTasks(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    beforeDateStr: string;
    childId?: string;
    nowIso: string;
  },
): Promise<TaskInstance[]> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid, ['GUARDIAN']);
    const candidates = await repos.tasks.listInstancesByFamilyAndDateRange(
      params.familyId,
      '1970-01-01',
      params.beforeDateStr,
      params.childId,
    );

    const expired: TaskInstance[] = [];
    for (const task of candidates) {
      if (task.scheduledDate < params.beforeDateStr && task.status === 'PENDING') {
        const result = transitionTask(task, {
          type: 'EXPIRE',
          actorRole: 'GUARDIAN',
          nowIso: params.nowIso,
        });
        expired.push(result.task);
      }
    }

    if (expired.length > 0) {
      await repos.tasks.saveInstances(expired);
    }

    return expired;
  });
}

/**
 * Scenario B: Child requests help without losing points or blocking resumption.
 */
export async function requestTaskHelp(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    instanceId: string;
    tag: HelpRequestTag;
    message?: string;
    nowIso: string;
  },
): Promise<TaskInstance> {
  return tx.runInTransaction(async (repos) => {
    const { member, task } = await getAuthorizedTask(
      repos,
      params.familyId,
      params.actorUid,
      params.instanceId,
    );

    const result = transitionTask(task, {
      type: 'REQUEST_HELP',
      actorRole: member.role,
      tag: params.tag,
      ...(params.message ? { message: params.message } : {}),
      nowIso: params.nowIso,
    });

    await repos.tasks.upsertInstance(result.task);
    await repos.alerts.upsertAlert({
      id: `help_${task.id}_${params.nowIso}`,
      familyId: task.familyId,
      childId: task.childId,
      type: 'HELP_REQUESTED',
      severity: 'PRIORITY',
      title: `Pedido de ajuda: ${task.title}`,
      message: params.message?.trim() || `Tag: ${params.tag}`,
      referenceId: task.id,
      read: false,
      createdAt: params.nowIso,
    });

    return result.task;
  });
}

export async function completeTask(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string; instanceId: string; nowIso: string },
): Promise<{ task: TaskInstance; pointsCredited: boolean }> {
  return tx.runInTransaction(async (repos) => {
    const { member, task } = await getAuthorizedTask(
      repos,
      params.familyId,
      params.actorUid,
      params.instanceId,
    );

    const result = transitionTask(task, {
      type: 'COMPLETE',
      actorRole: member.role,
      nowIso: params.nowIso,
    });

    const preparedRewards = result.shouldCreditPoints
      ? await prepareCompletionRewards(repos, result.task, params.actorUid, params.nowIso)
      : null;

    await repos.tasks.upsertInstance(result.task);

    let pointsCredited = false;
    if (preparedRewards) {
      const credit = await commitCompletionRewards(repos, result.task, preparedRewards);
      pointsCredited = credit.ledgerCredited;
    } else if (result.task.status === 'AWAITING_CONFIRMATION') {
      await repos.alerts.upsertAlert({
        // A new id per submission: the child may create alerts but not rewrite them.
        id: `confirm_${task.id}_${params.nowIso}`,
        familyId: task.familyId,
        childId: task.childId,
        type: 'AWAITING_CONFIRMATION',
        severity: 'INFO',
        title: `Aguardando confirmação: ${task.title}`,
        message: `${task.points} pontos aguardando validação.`,
        referenceId: task.id,
        read: false,
        createdAt: params.nowIso,
      });
    }

    return { task: result.task, pointsCredited };
  });
}

export interface ConfirmTaskResult {
  task: TaskInstance;
  confirmedNow: boolean;
  alreadyConfirmed: boolean;
}

/**
 * Scenario C: Idempotent conditional confirmation inside runInTransaction.
 * Concurrent clicks by two guardians (Ana & Bruno) credit points strictly once.
 */
export async function confirmTask(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string; instanceId: string; nowIso: string },
): Promise<ConfirmTaskResult> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid, ['GUARDIAN']);
    const task = await repos.tasks.getInstance(params.familyId, params.instanceId);
    if (!task) {
      throw new EntityNotFoundError('TaskInstance', params.instanceId);
    }

    if (task.status === 'COMPLETED') {
      return { task, confirmedNow: false, alreadyConfirmed: true };
    }

    const result = transitionTask(task, {
      type: 'CONFIRM',
      actorRole: 'GUARDIAN',
      actorUid: params.actorUid,
      nowIso: params.nowIso,
    });

    const preparedRewards = await prepareCompletionRewards(
      repos,
      result.task,
      params.actorUid,
      params.nowIso,
    );

    await repos.tasks.upsertInstance(result.task);
    await commitCompletionRewards(repos, result.task, preparedRewards);

    await repos.auditLogs.append({
      id: `audit_confirm_${task.id}_${params.nowIso}`,
      familyId: task.familyId,
      actorUid: params.actorUid,
      actorRole: 'GUARDIAN',
      action: 'TASK_CONFIRMED',
      targetType: 'TASK_INSTANCE',
      targetId: task.id,
      metadata: { points: task.points },
      createdAt: params.nowIso,
    });

    return { task: result.task, confirmedNow: true, alreadyConfirmed: false };
  });
}

export async function confirmTasksBatch(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string; instanceIds: readonly string[]; nowIso: string },
): Promise<ConfirmTaskResult[]> {
  const results: ConfirmTaskResult[] = [];
  for (const instanceId of params.instanceIds) {
    results.push(
      await confirmTask(tx, {
        familyId: params.familyId,
        actorUid: params.actorUid,
        instanceId,
        nowIso: params.nowIso,
      }),
    );
  }
  return results;
}

export async function requestTaskRevision(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string; instanceId: string; note: string; nowIso: string },
): Promise<TaskInstance> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid, ['GUARDIAN']);
    const task = await repos.tasks.getInstance(params.familyId, params.instanceId);
    if (!task) {
      throw new EntityNotFoundError('TaskInstance', params.instanceId);
    }

    const result = transitionTask(task, {
      type: 'REQUEST_REVISION',
      actorRole: 'GUARDIAN',
      actorUid: params.actorUid,
      note: params.note.trim(),
      nowIso: params.nowIso,
    });

    await repos.tasks.upsertInstance(result.task);
    return result.task;
  });
}

/**
 * Scenario C + E: Guardian reverts an improper approval (COMPLETED -> REVISED).
 * Writes an auditable reversal entry (`reversal_{instanceId}`) and transitions any
 * pending REDEMPTION_REQUESTED exceeding remaining net balance to ON_HOLD_BALANCE.
 */
export async function revertCompletedTask(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    instanceId: string;
    reason: string;
    nowIso: string;
  },
): Promise<{
  task: TaskInstance;
  reversalCreated: boolean;
  heldRedemptions: Redemption[];
}> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid, ['GUARDIAN']);
    const task = await repos.tasks.getInstance(params.familyId, params.instanceId);
    if (!task) {
      throw new EntityNotFoundError('TaskInstance', params.instanceId);
    }

    if (task.status === 'REVISED') {
      return { task, reversalCreated: false, heldRedemptions: [] };
    }

    const result = transitionTask(task, {
      type: 'REVERT_APPROVAL',
      actorRole: 'GUARDIAN',
      actorUid: params.actorUid,
      reason: params.reason.trim(),
      nowIso: params.nowIso,
    });

    const reversalId = `reversal_${task.id}`;
    const [existingReversal, ledgerEntries, redemptions] = await Promise.all([
      repos.gamification.getLedgerEntry(task.familyId, reversalId),
      repos.gamification.listLedgerEntries(task.familyId, task.childId),
      repos.gamification.listRedemptions(task.familyId, task.childId),
    ]);

    const reversalEntry: PointLedgerEntry = {
      id: reversalId,
      familyId: task.familyId,
      childId: task.childId,
      type: 'TASK_REVERSAL',
      amount: -Math.abs(task.points),
      reason: `Estorno de aprovação: ${task.title} (${params.reason.trim()})`,
      referenceId: task.id,
      createdBy: params.actorUid,
      createdAt: params.nowIso,
    };

    const reversalCreated = !existingReversal;
    const updatedLedger = reversalCreated ? [...ledgerEntries, reversalEntry] : ledgerEntries;
    const balance = calculateChildBalance(updatedLedger, redemptions);
    const toHold = selectPendingRedemptionsToHold(balance.totalPoints, redemptions);

    // Phase 2: All writes after all reads
    await repos.tasks.upsertInstance(result.task);
    if (reversalCreated) {
      await repos.gamification.saveLedgerEntry(reversalEntry);
    }

    const heldRedemptions: Redemption[] = [];
    for (const pending of toHold) {
      const updatedRedemption: Redemption = {
        ...pending,
        status: 'ON_HOLD_BALANCE',
        resolutionNote: 'Saldo líquido insuficiente após estorno de tarefa.',
      };
      await repos.gamification.upsertRedemption(updatedRedemption);
      heldRedemptions.push(updatedRedemption);

      await repos.alerts.upsertAlert({
        id: `hold_${pending.id}`,
        familyId: task.familyId,
        childId: task.childId,
        type: 'REDEMPTION_ON_HOLD_BALANCE',
        severity: 'PRIORITY',
        title: `Resgate em espera de saldo: ${pending.rewardTitle}`,
        message: 'Um estorno reduziu o saldo disponível para este resgate pendente.',
        referenceId: pending.id,
        read: false,
        createdAt: params.nowIso,
      });
    }

    await repos.auditLogs.append({
      id: `audit_revert_${task.id}`,
      familyId: task.familyId,
      actorUid: params.actorUid,
      actorRole: 'GUARDIAN',
      action: 'TASK_APPROVAL_REVERTED',
      targetType: 'TASK_INSTANCE',
      targetId: task.id,
      metadata: {
        reversedPoints: task.points,
        heldRedemptionIds: heldRedemptions.map((r) => r.id),
      },
      createdAt: params.nowIso,
    });

    return { task: result.task, reversalCreated, heldRedemptions };
  });
}
