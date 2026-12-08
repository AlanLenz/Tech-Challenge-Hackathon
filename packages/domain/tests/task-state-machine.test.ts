import { describe, expect, it } from 'vitest';
import {
  InvalidStateTransitionError,
  type TaskInstance,
  transitionTask,
  UnauthorizedActorError,
} from '../src/index.js';

function makeTask(overrides: Partial<TaskInstance> = {}): TaskInstance {
  return {
    id: 'tpl-1_2026-12-08',
    familyId: 'fam-1',
    templateId: 'tpl-1',
    childId: 'child-1',
    scheduledDate: '2026-12-08',
    period: 'AFTERNOON',
    orderIndex: 0,
    title: 'Organizar mochila',
    icon: 'backpack',
    skillCategory: 'ORGANIZATION',
    steps: [{ id: 's1', title: 'Separar cadernos', order: 0 }],
    confirmationLevel: 'GUARDIAN_REQUIRED',
    points: 20,
    choiceMode: 'NONE',
    status: 'PENDING',
    hadHelpRequest: false,
    helpRequests: [],
    createdAt: '2026-12-08T08:00:00.000Z',
    updatedAt: '2026-12-08T08:00:00.000Z',
    ...overrides,
  };
}

describe('TaskInstance State Machine', () => {
  it('completes AUTO task directly from IN_PROGRESS to COMPLETED and credits points', () => {
    const pending = makeTask({ confirmationLevel: 'AUTO' });
    const started = transitionTask(pending, {
      type: 'START',
      actorRole: 'CHILD',
      nowIso: '2026-12-08T14:00:00.000Z',
    }).task;

    expect(started.status).toBe('IN_PROGRESS');

    const completed = transitionTask(started, {
      type: 'COMPLETE',
      actorRole: 'CHILD',
      nowIso: '2026-12-08T14:15:00.000Z',
    });

    expect(completed.task.status).toBe('COMPLETED');
    expect(completed.task.confirmedBy).toBe('AUTO');
    expect(completed.shouldCreditPoints).toBe(true);
    expect(completed.shouldUpdateSkill).toBe(true);
  });

  it('routes GUARDIAN_REQUIRED task to AWAITING_CONFIRMATION and requires GUARDIAN to confirm', () => {
    const inProgress = makeTask({ status: 'IN_PROGRESS', confirmationLevel: 'GUARDIAN_REQUIRED' });
    const submitted = transitionTask(inProgress, {
      type: 'COMPLETE',
      actorRole: 'CHILD',
      nowIso: '2026-12-08T15:00:00.000Z',
    });

    expect(submitted.task.status).toBe('AWAITING_CONFIRMATION');
    expect(submitted.shouldCreditPoints).toBe(false);

    expect(() =>
      transitionTask(submitted.task, {
        type: 'CONFIRM',
        actorRole: 'CHILD',
        actorUid: 'child-uid',
        nowIso: '2026-12-08T15:05:00.000Z',
      }),
    ).toThrow(UnauthorizedActorError);

    const confirmed = transitionTask(submitted.task, {
      type: 'CONFIRM',
      actorRole: 'GUARDIAN',
      actorUid: 'ana-uid',
      nowIso: '2026-12-08T15:06:00.000Z',
    });

    expect(confirmed.task.status).toBe('COMPLETED');
    expect(confirmed.task.confirmedBy).toBe('ana-uid');
    expect(confirmed.shouldCreditPoints).toBe(true);
  });

  it('allows PAUSED and HELP_REQUESTED transitions and resumption without blocking', () => {
    const inProgress = makeTask({ status: 'IN_PROGRESS' });
    const paused = transitionTask(inProgress, {
      type: 'PAUSE',
      actorRole: 'CHILD',
      nowIso: '2026-12-08T16:00:00.000Z',
    }).task;
    expect(paused.status).toBe('PAUSED');

    const resumedFromPause = transitionTask(paused, {
      type: 'RESUME',
      actorRole: 'CHILD',
      nowIso: '2026-12-08T16:10:00.000Z',
    }).task;
    expect(resumedFromPause.status).toBe('IN_PROGRESS');

    const helpRequested = transitionTask(resumedFromPause, {
      type: 'REQUEST_HELP',
      actorRole: 'CHILD',
      tag: 'DID_NOT_UNDERSTAND',
      message: 'Não achei o livro de ciências',
      nowIso: '2026-12-08T16:15:00.000Z',
    }).task;
    expect(helpRequested.status).toBe('HELP_REQUESTED');
    expect(helpRequested.hadHelpRequest).toBe(true);
    expect(helpRequested.helpRequests).toHaveLength(1);

    const resumedFromHelp = transitionTask(helpRequested, {
      type: 'RESUME',
      actorRole: 'CHILD',
      nowIso: '2026-12-08T16:20:00.000Z',
    }).task;
    expect(resumedFromHelp.status).toBe('IN_PROGRESS');
  });

  it('supports NEEDS_REVISION -> IN_PROGRESS and COMPLETED -> REVISED by guardian', () => {
    const awaiting = makeTask({ status: 'AWAITING_CONFIRMATION' });
    const revision = transitionTask(awaiting, {
      type: 'REQUEST_REVISION',
      actorRole: 'GUARDIAN',
      actorUid: 'bruno-uid',
      note: 'Faltou guardar o estojo.',
      nowIso: '2026-12-08T17:00:00.000Z',
    }).task;
    expect(revision.status).toBe('NEEDS_REVISION');

    const resumed = transitionTask(revision, {
      type: 'RESUME',
      actorRole: 'CHILD',
      nowIso: '2026-12-08T17:10:00.000Z',
    }).task;
    expect(resumed.status).toBe('IN_PROGRESS');

    const completed = makeTask({ status: 'COMPLETED', confirmedBy: 'bruno-uid' });
    const reverted = transitionTask(completed, {
      type: 'REVERT_APPROVAL',
      actorRole: 'GUARDIAN',
      actorUid: 'ana-uid',
      reason: 'Aprovada por engano',
      nowIso: '2026-12-08T18:00:00.000Z',
    });
    expect(reverted.task.status).toBe('REVISED');
    expect(reverted.shouldReversePoints).toBe(true);

    expect(() =>
      transitionTask(reverted.task, {
        type: 'CONFIRM',
        actorRole: 'GUARDIAN',
        actorUid: 'ana-uid',
        nowIso: '2026-12-08T18:05:00.000Z',
      }),
    ).toThrow(InvalidStateTransitionError);
  });
});
