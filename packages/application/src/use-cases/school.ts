import {
  type SchoolEvent,
  type TaskInstance,
  type TransactionRunner,
  ValidationError,
} from '@parenting-tools/domain';
import { requireFamilyMember } from '../helpers/authorization.js';

export async function upsertSchoolEvent(
  tx: TransactionRunner,
  actorUid: string,
  event: SchoolEvent,
): Promise<SchoolEvent> {
  if (!event.title.trim()) {
    throw new ValidationError('School event title is required.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event.date)) {
    throw new ValidationError('School event date is required.');
  }

  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, event.familyId, actorUid, ['GUARDIAN']);
    await repos.schoolEvents.upsertEvent(event);
    return event;
  });
}

export async function deleteSchoolEvent(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string; eventId: string },
): Promise<void> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid, ['GUARDIAN']);
    await repos.schoolEvents.deleteEvent(params.familyId, params.eventId);
  });
}

/** Every school event of the family (past and future), ordered by date. */
export async function listSchoolEvents(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string },
): Promise<SchoolEvent[]> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid, ['GUARDIAN']);
    return repos.schoolEvents.listEventsByDateRange(params.familyId, '0000-01-01', '9999-12-31');
  });
}

export async function getWeeklyOrDailyTimeline(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    startDate: string;
    endDate: string;
    childId?: string;
  },
): Promise<{ tasks: TaskInstance[]; schoolEvents: SchoolEvent[] }> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid);
    const [tasks, schoolEvents] = await Promise.all([
      repos.tasks.listInstancesByFamilyAndDateRange(
        params.familyId,
        params.startDate,
        params.endDate,
        params.childId,
      ),
      repos.schoolEvents.listEventsByDateRange(
        params.familyId,
        params.startDate,
        params.endDate,
        params.childId,
      ),
    ]);
    return { tasks, schoolEvents };
  });
}
