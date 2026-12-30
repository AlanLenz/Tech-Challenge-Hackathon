import {
  type Achievement,
  calculateChildBalance,
  type ChildBalanceSummary,
  EntityNotFoundError,
  InsufficientBalanceError,
  type PointLedgerEntry,
  type Redemption,
  type Reward,
  type SkillProgress,
  type TransactionRunner,
  UnauthorizedActorError,
  ValidationError,
} from '@parenting-tools/domain';
import { requireFamilyMember } from '../helpers/authorization.js';

export async function upsertReward(
  tx: TransactionRunner,
  actorUid: string,
  reward: Reward,
): Promise<Reward> {
  if (
    !Number.isInteger(reward.costPoints) ||
    reward.costPoints <= 0 ||
    reward.costPoints > 100000
  ) {
    throw new ValidationError('Reward costPoints must be an integer greater than zero.');
  }
  if (!reward.title.trim() || reward.title.length > 200) {
    throw new ValidationError('Reward title is required.');
  }

  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, reward.familyId, actorUid, ['GUARDIAN']);
    await repos.gamification.upsertReward(reward);
    return reward;
  });
}

/** Active rewards of the family store, cheapest first. */
export async function listRewards(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string },
): Promise<Reward[]> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid);
    const rewards = await repos.gamification.listRewards(params.familyId);
    return rewards.filter((r) => r.active).sort((a, b) => a.costPoints - b.costPoints);
  });
}

/** Redemptions of every child still waiting for a guardian decision, oldest first. */
export async function listOpenRedemptions(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string },
): Promise<Redemption[]> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid, ['GUARDIAN']);
    const children = await repos.families.listChildren(params.familyId);
    const perChild = await Promise.all(
      children.map((child) => repos.gamification.listRedemptions(params.familyId, child.id)),
    );
    return perChild
      .flat()
      .filter((r) => r.status === 'REDEMPTION_REQUESTED' || r.status === 'ON_HOLD_BALANCE')
      .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
  });
}

/**
 * Scenario E: Atomic point reservation with idempotencyKey.
 * Prevents double-click duplicates and spending above `available = total - reserved`.
 */
export async function requestRedemption(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    childId: string;
    rewardId: string;
    redemptionId: string;
    idempotencyKey: string;
    nowIso: string;
  },
): Promise<{ redemption: Redemption; createdNow: boolean; balance: ChildBalanceSummary }> {
  return tx.runInTransaction(async (repos) => {
    const member = await requireFamilyMember(repos, params.familyId, params.actorUid);
    if (member.role === 'CHILD' && member.childId && member.childId !== params.childId) {
      throw new UnauthorizedActorError('Child cannot request redemption for another child.');
    }

    const existing = await repos.gamification.getRedemptionByIdempotencyKey(
      params.familyId,
      params.childId,
      params.idempotencyKey,
    );
    const ledgerEntries = await repos.gamification.listLedgerEntries(
      params.familyId,
      params.childId,
    );
    const redemptions = await repos.gamification.listRedemptions(params.familyId, params.childId);

    if (existing) {
      return {
        redemption: existing,
        createdNow: false,
        balance: calculateChildBalance(ledgerEntries, redemptions),
      };
    }

    const reward = await repos.gamification.getReward(params.familyId, params.rewardId);
    if (!reward || !reward.active) {
      throw new EntityNotFoundError('Reward', params.rewardId);
    }

    const balance = calculateChildBalance(ledgerEntries, redemptions);
    if (balance.availablePoints < reward.costPoints) {
      throw new InsufficientBalanceError(balance.availablePoints, reward.costPoints);
    }

    const redemption: Redemption = {
      id: params.redemptionId,
      familyId: params.familyId,
      childId: params.childId,
      rewardId: reward.id,
      rewardTitle: reward.title,
      costPoints: reward.costPoints,
      idempotencyKey: params.idempotencyKey,
      status: 'REDEMPTION_REQUESTED',
      requestedAt: params.nowIso,
    };

    await repos.gamification.upsertRedemption(redemption);
    await repos.alerts.upsertAlert({
      id: `redemption_${redemption.id}`,
      familyId: params.familyId,
      childId: params.childId,
      type: 'REDEMPTION_REQUESTED',
      severity: 'INFO',
      title: `Pedido de troca: ${reward.title}`,
      message: `${reward.costPoints} pontos reservados aguardando aprovação.`,
      referenceId: redemption.id,
      read: false,
      createdAt: params.nowIso,
    });

    const updatedBalance = calculateChildBalance(ledgerEntries, [...redemptions, redemption]);
    return { redemption, createdNow: true, balance: updatedBalance };
  });
}

export async function resolveRedemption(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    redemptionId: string;
    decision: 'APPROVE' | 'CANCEL';
    note?: string;
    nowIso: string;
  },
): Promise<{ redemption: Redemption; balance: ChildBalanceSummary }> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid, ['GUARDIAN']);
    const redemption = await repos.gamification.getRedemption(params.familyId, params.redemptionId);
    if (!redemption) {
      throw new EntityNotFoundError('Redemption', params.redemptionId);
    }

    const [ledgerEntries, redemptions] = await Promise.all([
      repos.gamification.listLedgerEntries(params.familyId, redemption.childId),
      repos.gamification.listRedemptions(params.familyId, redemption.childId),
    ]);

    if (redemption.status === 'APPROVED' || redemption.status === 'CANCELLED') {
      return { redemption, balance: calculateChildBalance(ledgerEntries, redemptions) };
    }

    let debitEntryToSave: PointLedgerEntry | null = null;
    if (params.decision === 'APPROVE') {
      const balance = calculateChildBalance(ledgerEntries, redemptions);
      const effectiveAvailable =
        redemption.status === 'REDEMPTION_REQUESTED'
          ? balance.availablePoints + redemption.costPoints
          : balance.availablePoints;

      if (effectiveAvailable < redemption.costPoints) {
        throw new InsufficientBalanceError(effectiveAvailable, redemption.costPoints);
      }

      const debitId = `redemption_${redemption.id}`;
      const existingDebit = await repos.gamification.getLedgerEntry(params.familyId, debitId);
      if (!existingDebit) {
        debitEntryToSave = {
          id: debitId,
          familyId: params.familyId,
          childId: redemption.childId,
          type: 'REDEMPTION_DEBIT',
          amount: -Math.abs(redemption.costPoints),
          reason: `Resgate aprovado: ${redemption.rewardTitle}`,
          referenceId: redemption.id,
          createdBy: params.actorUid,
          createdAt: params.nowIso,
        };
      }
    }

    const updated: Redemption = {
      ...redemption,
      status: params.decision === 'APPROVE' ? 'APPROVED' : 'CANCELLED',
      resolvedBy: params.actorUid,
      resolvedAt: params.nowIso,
      ...(params.note ? { resolutionNote: params.note } : {}),
    };

    // Phase 2: All writes after all reads
    if (debitEntryToSave) {
      await repos.gamification.saveLedgerEntry(debitEntryToSave);
    }
    await repos.gamification.upsertRedemption(updated);

    const finalLedger = debitEntryToSave ? [...ledgerEntries, debitEntryToSave] : ledgerEntries;
    const finalRedemptions = redemptions.map((r) => (r.id === updated.id ? updated : r));

    return {
      redemption: updated,
      balance: calculateChildBalance(finalLedger, finalRedemptions),
    };
  });
}

export async function getChildProgressSummary(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string; childId: string },
): Promise<{
  balance: ChildBalanceSummary;
  skills: SkillProgress[];
  achievements: Achievement[];
  ledger: PointLedgerEntry[];
  redemptions: Redemption[];
}> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid);
    const [ledger, redemptions, skills, achievements] = await Promise.all([
      repos.gamification.listLedgerEntries(params.familyId, params.childId),
      repos.gamification.listRedemptions(params.familyId, params.childId),
      repos.gamification.listSkillsProgress(params.familyId, params.childId),
      repos.gamification.listAchievements(params.familyId, params.childId),
    ]);

    return {
      balance: calculateChildBalance(ledger, redemptions),
      skills,
      achievements,
      ledger,
      redemptions,
    };
  });
}
