import type {
  HelpRequestRecord,
  HelpRequestTag,
  TaskInstance,
  TaskStatus,
} from '../entities/task.js';
import {
  EntityNotFoundError,
  InvalidStateTransitionError,
  UnauthorizedActorError,
} from '../errors.js';

export type TaskActorRole = 'GUARDIAN' | 'CHILD' | 'SYSTEM';

export type TaskTransitionCommand =
  | { type: 'START'; actorRole: TaskActorRole; nowIso: string }
  | { type: 'SKIP_BY_CHOICE'; actorRole: TaskActorRole; nowIso: string }
  | { type: 'EXPIRE'; actorRole: TaskActorRole; nowIso: string }
  | { type: 'PAUSE'; actorRole: TaskActorRole; nowIso: string }
  | { type: 'RESUME'; actorRole: TaskActorRole; nowIso: string }
  | {
      type: 'TOGGLE_STEP';
      actorRole: TaskActorRole;
      stepId: string;
      completed?: boolean;
      nowIso: string;
    }
  | {
      type: 'REQUEST_HELP';
      actorRole: TaskActorRole;
      nowIso: string;
      tag: HelpRequestTag;
      message?: string;
    }
  | { type: 'COMPLETE'; actorRole: TaskActorRole; nowIso: string }
  | { type: 'CONFIRM'; actorRole: TaskActorRole; actorUid: string; nowIso: string }
  | {
      type: 'REQUEST_REVISION';
      actorRole: TaskActorRole;
      actorUid: string;
      note: string;
      nowIso: string;
    }
  | {
      type: 'REVERT_APPROVAL';
      actorRole: TaskActorRole;
      actorUid: string;
      reason: string;
      nowIso: string;
    };

const ALLOWED_TRANSITIONS: Record<TaskStatus, readonly TaskStatus[]> = {
  PENDING: ['IN_PROGRESS', 'SKIPPED_BY_CHOICE', 'EXPIRED'],
  IN_PROGRESS: ['PAUSED', 'HELP_REQUESTED', 'COMPLETED', 'AWAITING_CONFIRMATION'],
  PAUSED: ['IN_PROGRESS'],
  HELP_REQUESTED: ['IN_PROGRESS'],
  SKIPPED_BY_CHOICE: [],
  EXPIRED: [],
  AWAITING_CONFIRMATION: ['COMPLETED', 'NEEDS_REVISION'],
  NEEDS_REVISION: ['IN_PROGRESS'],
  COMPLETED: ['REVISED'],
  REVISED: [],
};

export function canTransitionTaskStatus(from: TaskStatus, to: TaskStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

function assertActor(
  actorRole: TaskActorRole,
  allowed: readonly TaskActorRole[],
  actionName: string,
): void {
  if (!allowed.includes(actorRole)) {
    throw new UnauthorizedActorError(
      `Actor role ${actorRole} is not permitted to perform ${actionName}.`,
    );
  }
}

function assertTransition(from: TaskStatus, to: TaskStatus, reason?: string): void {
  if (!canTransitionTaskStatus(from, to)) {
    throw new InvalidStateTransitionError(from, to, reason);
  }
}

export interface TaskTransitionResult {
  task: TaskInstance;
  shouldCreditPoints: boolean;
  shouldReversePoints: boolean;
  shouldUpdateSkill: boolean;
}

/**
 * Pure deterministic state machine transition for TaskInstance (Scenarios A–C).
 */
export function transitionTask(
  current: TaskInstance,
  command: TaskTransitionCommand,
): TaskTransitionResult {
  switch (command.type) {
    case 'START': {
      assertActor(command.actorRole, ['CHILD', 'GUARDIAN'], 'START');
      assertTransition(current.status, 'IN_PROGRESS');
      return {
        task: {
          ...current,
          status: 'IN_PROGRESS',
          startedAt: current.startedAt ?? command.nowIso,
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: false,
        shouldReversePoints: false,
        shouldUpdateSkill: false,
      };
    }

    case 'SKIP_BY_CHOICE': {
      assertActor(command.actorRole, ['CHILD'], 'SKIP_BY_CHOICE');
      assertTransition(current.status, 'SKIPPED_BY_CHOICE');
      return {
        task: {
          ...current,
          status: 'SKIPPED_BY_CHOICE',
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: false,
        shouldReversePoints: false,
        shouldUpdateSkill: false,
      };
    }

    case 'EXPIRE': {
      assertActor(command.actorRole, ['SYSTEM', 'GUARDIAN'], 'EXPIRE');
      assertTransition(current.status, 'EXPIRED');
      return {
        task: {
          ...current,
          status: 'EXPIRED',
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: false,
        shouldReversePoints: false,
        shouldUpdateSkill: false,
      };
    }

    case 'PAUSE': {
      assertActor(command.actorRole, ['CHILD'], 'PAUSE');
      assertTransition(current.status, 'PAUSED');
      return {
        task: {
          ...current,
          status: 'PAUSED',
          pausedAt: command.nowIso,
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: false,
        shouldReversePoints: false,
        shouldUpdateSkill: false,
      };
    }

    case 'RESUME': {
      assertActor(command.actorRole, ['CHILD'], 'RESUME');
      if (
        current.status !== 'PAUSED' &&
        current.status !== 'HELP_REQUESTED' &&
        current.status !== 'NEEDS_REVISION'
      ) {
        throw new InvalidStateTransitionError(
          current.status,
          'IN_PROGRESS',
          'RESUME is only valid from PAUSED, HELP_REQUESTED, or NEEDS_REVISION.',
        );
      }
      return {
        task: {
          ...current,
          status: 'IN_PROGRESS',
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: false,
        shouldReversePoints: false,
        shouldUpdateSkill: false,
      };
    }

    case 'TOGGLE_STEP': {
      assertActor(command.actorRole, ['CHILD', 'GUARDIAN'], 'TOGGLE_STEP');
      if (current.status !== 'IN_PROGRESS') {
        throw new InvalidStateTransitionError(
          current.status,
          'IN_PROGRESS',
          'Task steps can only be updated while task is IN_PROGRESS.',
        );
      }
      const stepExists = current.steps.some((step) => step.id === command.stepId);
      if (!stepExists) {
        throw new EntityNotFoundError('TaskStep', command.stepId);
      }
      const nextSteps = current.steps.map((step) =>
        step.id === command.stepId
          ? {
              ...step,
              completed: command.completed ?? !step.completed,
            }
          : step,
      );
      return {
        task: {
          ...current,
          steps: nextSteps,
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: false,
        shouldReversePoints: false,
        shouldUpdateSkill: false,
      };
    }

    case 'REQUEST_HELP': {
      assertActor(command.actorRole, ['CHILD'], 'REQUEST_HELP');
      assertTransition(current.status, 'HELP_REQUESTED');
      const helpRecord: HelpRequestRecord = {
        requestedAt: command.nowIso,
        tag: command.tag,
        ...(command.message ? { message: command.message } : {}),
      };
      return {
        task: {
          ...current,
          status: 'HELP_REQUESTED',
          hadHelpRequest: true,
          helpRequests: [...current.helpRequests, helpRecord],
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: false,
        shouldReversePoints: false,
        shouldUpdateSkill: false,
      };
    }

    case 'COMPLETE': {
      assertActor(command.actorRole, ['CHILD', 'GUARDIAN'], 'COMPLETE');
      const targetStatus: TaskStatus =
        current.confirmationLevel === 'AUTO' ? 'COMPLETED' : 'AWAITING_CONFIRMATION';
      assertTransition(current.status, targetStatus);
      const isAuto = targetStatus === 'COMPLETED';
      return {
        task: {
          ...current,
          status: targetStatus,
          completedAt: command.nowIso,
          ...(isAuto ? { confirmedBy: 'AUTO', confirmedAt: command.nowIso } : {}),
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: isAuto,
        shouldReversePoints: false,
        shouldUpdateSkill: isAuto,
      };
    }

    case 'CONFIRM': {
      assertActor(command.actorRole, ['GUARDIAN'], 'CONFIRM');
      assertTransition(
        current.status,
        'COMPLETED',
        'Task must be in AWAITING_CONFIRMATION to be confirmed by a guardian.',
      );
      return {
        task: {
          ...current,
          status: 'COMPLETED',
          confirmedBy: command.actorUid,
          confirmedAt: command.nowIso,
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: true,
        shouldReversePoints: false,
        shouldUpdateSkill: true,
      };
    }

    case 'REQUEST_REVISION': {
      assertActor(command.actorRole, ['GUARDIAN'], 'REQUEST_REVISION');
      assertTransition(current.status, 'NEEDS_REVISION');
      return {
        task: {
          ...current,
          status: 'NEEDS_REVISION',
          revisionNote: command.note,
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: false,
        shouldReversePoints: false,
        shouldUpdateSkill: false,
      };
    }

    case 'REVERT_APPROVAL': {
      assertActor(command.actorRole, ['GUARDIAN'], 'REVERT_APPROVAL');
      assertTransition(current.status, 'REVISED');
      return {
        task: {
          ...current,
          status: 'REVISED',
          revisedBy: command.actorUid,
          revisedAt: command.nowIso,
          revisionNote: command.reason,
          updatedAt: command.nowIso,
        },
        shouldCreditPoints: false,
        shouldReversePoints: true,
        shouldUpdateSkill: false,
      };
    }
  }
}
