import type { SkillCategory } from './gamification.js';

export type DayPeriod = 'MORNING' | 'AFTERNOON' | 'NIGHT';

export type ConfirmationLevel = 'AUTO' | 'GUARDIAN_REQUIRED';

export type ChoiceMode = 'NONE' | 'FREE_ORDER' | 'PICK_ONE_OF_THREE';

export type RecurrenceFrequency = 'ONCE' | 'DAILY' | 'WEEKLY';

export interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  /** ISO day-of-week numbers: 0 (Sun) .. 6 (Sat). Required when frequency === 'WEEKLY'. */
  daysOfWeek?: number[];
  /** YYYY-MM-DD */
  startDate: string;
  /** Optional YYYY-MM-DD */
  endDate?: string;
}

export interface TaskStep {
  id: string;
  title: string;
  order: number;
  completed?: boolean;
}

export type TaskStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'PAUSED'
  | 'HELP_REQUESTED'
  | 'SKIPPED_BY_CHOICE'
  | 'EXPIRED'
  | 'AWAITING_CONFIRMATION'
  | 'COMPLETED'
  | 'NEEDS_REVISION'
  | 'REVISED';

export type HelpRequestTag = 'DID_NOT_UNDERSTAND' | 'NEED_MATERIAL' | 'TOO_TIRED' | 'OTHER';

export interface HelpRequestRecord {
  requestedAt: string;
  tag: HelpRequestTag;
  message?: string;
}

export interface TaskTemplate {
  id: string;
  familyId: string;
  childId: string;
  title: string;
  description?: string;
  icon: string;
  skillCategory: SkillCategory;
  steps: TaskStep[];
  recurrence: RecurrenceRule;
  period: DayPeriod;
  scheduledTime?: string;
  timerMinutes?: number;
  confirmationLevel: ConfirmationLevel;
  points: number;
  choiceMode: ChoiceMode;
  /** Identifies a 1-of-3 choice group when choiceMode === 'PICK_ONE_OF_THREE'. */
  choiceGroupId?: string;
  active: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskInstance {
  id: string;
  familyId: string;
  templateId: string;
  childId: string;
  /** YYYY-MM-DD */
  scheduledDate: string;
  period: DayPeriod;
  scheduledTime?: string;
  orderIndex: number;
  title: string;
  description?: string;
  icon: string;
  skillCategory: SkillCategory;
  steps: TaskStep[];
  timerMinutes?: number;
  confirmationLevel: ConfirmationLevel;
  points: number;
  choiceMode: ChoiceMode;
  choiceGroupId?: string;
  status: TaskStatus;
  hadHelpRequest: boolean;
  helpRequests: HelpRequestRecord[];
  startedAt?: string;
  pausedAt?: string;
  completedAt?: string;
  confirmedBy?: string;
  confirmedAt?: string;
  revisionNote?: string;
  revisedBy?: string;
  revisedAt?: string;
  createdAt: string;
  updatedAt: string;
}
