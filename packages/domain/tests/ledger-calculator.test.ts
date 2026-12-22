import { describe, expect, it } from 'vitest';
import {
  calculateChildBalance,
  type PointLedgerEntry,
  type Redemption,
  selectPendingRedemptionsToHold,
} from '../src/index.js';

function makeRedemption(overrides: Partial<Redemption> = {}): Redemption {
  return {
    id: 'red-1',
    familyId: 'fam-1',
    childId: 'marina',
    rewardId: 'rew-1',
    rewardTitle: 'Filme de sexta',
    costPoints: 30,
    idempotencyKey: 'idem-1',
    status: 'REDEMPTION_REQUESTED',
    requestedAt: '2026-12-08T12:00:00.000Z',
    ...overrides,
  };
}

describe('Ledger Calculator & Balance Conflict (Scenario E)', () => {
  it('computes totalEarned, totalReversed, totalSpent, reservedPoints, and availablePoints', () => {
    const ledger: PointLedgerEntry[] = [
      {
        id: 'task_1',
        familyId: 'fam-1',
        childId: 'marina',
        type: 'TASK_CREDIT',
        amount: 50,
        reason: 'Tarefa 1',
        referenceId: '1',
        createdBy: 'ana',
        createdAt: '2026-12-08T10:00:00.000Z',
      },
      {
        id: 'task_2',
        familyId: 'fam-1',
        childId: 'marina',
        type: 'TASK_CREDIT',
        amount: 40,
        reason: 'Tarefa 2',
        referenceId: '2',
        createdBy: 'ana',
        createdAt: '2026-12-08T11:00:00.000Z',
      },
      {
        id: 'reversal_2',
        familyId: 'fam-1',
        childId: 'marina',
        type: 'TASK_REVERSAL',
        amount: -40,
        reason: 'Estorno',
        referenceId: '2',
        createdBy: 'ana',
        createdAt: '2026-12-08T11:30:00.000Z',
      },
      {
        id: 'redemption_r0',
        familyId: 'fam-1',
        childId: 'marina',
        type: 'REDEMPTION_DEBIT',
        amount: -20,
        reason: 'Aprovada',
        referenceId: 'r0',
        createdBy: 'ana',
        createdAt: '2026-12-08T12:00:00.000Z',
      },
    ];

    const redemptions: Redemption[] = [
      makeRedemption({ id: 'r0', costPoints: 20, status: 'APPROVED' }),
      makeRedemption({ id: 'r1', costPoints: 15, status: 'REDEMPTION_REQUESTED' }),
      makeRedemption({ id: 'r2', costPoints: 10, status: 'ON_HOLD_BALANCE' }),
      makeRedemption({ id: 'r3', costPoints: 25, status: 'CANCELLED' }),
    ];

    const balance = calculateChildBalance(ledger, redemptions);
    expect(balance).toEqual({
      totalEarned: 90,
      totalReversed: 40,
      totalSpent: 20,
      totalPoints: 30,
      reservedPoints: 15,
      availablePoints: 15,
    });
  });

  it('selects newer excess pending redemptions for ON_HOLD_BALANCE in FIFO order', () => {
    const oldest = makeRedemption({
      id: 'red-old',
      costPoints: 30,
      requestedAt: '2026-12-08T10:00:00.000Z',
    });
    const middle = makeRedemption({
      id: 'red-mid',
      costPoints: 25,
      requestedAt: '2026-12-08T11:00:00.000Z',
    });
    const newest = makeRedemption({
      id: 'red-new',
      costPoints: 10,
      requestedAt: '2026-12-08T12:00:00.000Z',
    });
    const alreadyApproved = makeRedemption({
      id: 'red-approved',
      costPoints: 100,
      status: 'APPROVED',
      requestedAt: '2026-12-08T09:00:00.000Z',
    });

    // Net balance dropped to 35: oldest (30) fits; middle (25) does not; newest (10) also does not!
    // Wait: oldest (30) fits -> runningReserved = 30. middle (30+25 > 35) -> hold. newest (30+10 > 35) -> hold.
    const toHold = selectPendingRedemptionsToHold(35, [newest, oldest, alreadyApproved, middle]);
    expect(toHold.map((r) => r.id)).toEqual(['red-mid', 'red-new']);
  });

  it('holds all pending redemptions when net balance drops to zero or negative after prior spend', () => {
    const r1 = makeRedemption({ id: 'red-1', costPoints: 20 });
    const toHold = selectPendingRedemptionsToHold(-10, [r1]);
    expect(toHold.map((r) => r.id)).toEqual(['red-1']);
  });
});
