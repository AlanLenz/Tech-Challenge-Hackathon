import type {
  ChildBalanceSummary,
  PointLedgerEntry,
  Redemption,
} from '../entities/gamification.js';

/**
 * Computes net points, reserved points (pending redemptions), and available balance (Scenario E).
 */
export function calculateChildBalance(
  ledgerEntries: readonly PointLedgerEntry[],
  redemptions: readonly Redemption[],
): ChildBalanceSummary {
  let totalEarned = 0;
  let totalReversed = 0;
  let totalSpent = 0;

  for (const entry of ledgerEntries) {
    if (entry.type === 'TASK_CREDIT') {
      totalEarned += entry.amount;
    } else if (entry.type === 'TASK_REVERSAL') {
      totalReversed += Math.abs(entry.amount);
    } else if (entry.type === 'REDEMPTION_DEBIT') {
      totalSpent += Math.abs(entry.amount);
    }
  }

  const totalPoints = totalEarned - totalReversed - totalSpent;

  let reservedPoints = 0;
  for (const redemption of redemptions) {
    if (redemption.status === 'REDEMPTION_REQUESTED') {
      reservedPoints += redemption.costPoints;
    }
  }

  return {
    totalEarned,
    totalReversed,
    totalSpent,
    totalPoints,
    reservedPoints,
    availablePoints: totalPoints - reservedPoints,
  };
}

/**
 * Scenario E: When a prior task approval is reversed (REVISED), net points can drop below
 * currently reserved pending redemptions. Any pending redemptions exceeding totalPoints
 * (newest first) are flagged to transition to ON_HOLD_BALANCE without corrupting the ledger.
 */
export function selectPendingRedemptionsToHold(
  totalPointsAfterReversal: number,
  redemptions: readonly Redemption[],
): Redemption[] {
  const pending = redemptions
    .filter((item) => item.status === 'REDEMPTION_REQUESTED')
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));

  let runningReserved = 0;
  const toHold: Redemption[] = [];

  for (const item of pending) {
    if (runningReserved + item.costPoints <= totalPointsAfterReversal) {
      runningReserved += item.costPoints;
    } else {
      toHold.push(item);
    }
  }

  return toHold;
}
