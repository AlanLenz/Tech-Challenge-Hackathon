export type SkillCategory = 'ORGANIZATION' | 'STUDIES' | 'SELF_CARE' | 'COEXISTENCE';

export type SkillStage = 'SEED' | 'SPROUT' | 'TREE' | 'GUARDIAN';

export type AchievementCode =
  'FIRST_STEP' | 'BRAVE_COMMUNICATOR' | 'CONSISTENT_WEEK' | 'AUTONOMOUS_HERO';

export interface Achievement {
  code: AchievementCode;
  title: string;
  description: string;
  unlockedAt: string;
}

export interface SkillProgress {
  /** Deterministic id: `${childId}_${category}` */
  id: string;
  familyId: string;
  childId: string;
  category: SkillCategory;
  xp: number;
  stage: SkillStage;
  distinctActiveDays: string[];
  dailyXpMap: Record<string, number>;
  autonomousCompletions: number;
  helpAssistedCompletions: number;
  updatedAt: string;
}

export interface Reward {
  id: string;
  familyId: string;
  title: string;
  description?: string;
  icon: string;
  costPoints: number;
  active: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type PointLedgerEntryType = 'TASK_CREDIT' | 'TASK_REVERSAL' | 'REDEMPTION_DEBIT';

export interface PointLedgerEntry {
  /** Deterministic id: `task_${instanceId}`, `reversal_${instanceId}`, or `redemption_${redemptionId}` */
  id: string;
  familyId: string;
  childId: string;
  type: PointLedgerEntryType;
  /** Positive for credit, negative for reversal/debit. */
  amount: number;
  reason: string;
  referenceId: string;
  createdBy: string;
  createdAt: string;
}

export type RedemptionStatus =
  'REDEMPTION_REQUESTED' | 'APPROVED' | 'ON_HOLD_BALANCE' | 'CANCELLED';

export interface Redemption {
  id: string;
  familyId: string;
  childId: string;
  rewardId: string;
  rewardTitle: string;
  costPoints: number;
  idempotencyKey: string;
  status: RedemptionStatus;
  requestedAt: string;
  resolvedBy?: string;
  resolvedAt?: string;
  resolutionNote?: string;
}

export interface ChildBalanceSummary {
  totalEarned: number;
  totalReversed: number;
  totalSpent: number;
  /** Net points currently owned by the child (earned - reversed - spent). */
  totalPoints: number;
  /** Points locked in pending REDEMPTION_REQUESTED items. */
  reservedPoints: number;
  /** totalPoints - reservedPoints */
  availablePoints: number;
}
