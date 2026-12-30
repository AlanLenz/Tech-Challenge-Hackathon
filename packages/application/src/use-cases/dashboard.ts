import {
  materializeTasksForDate,
  type SchoolEvent,
  type TaskInstance,
  type TransactionRunner,
} from '@parenting-tools/domain';
import { requireFamilyMember } from '../helpers/authorization.js';

function nextDay(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export interface GuardianBoard {
  /** Occurrences of the week, plus the ones still to be materialized from today on. */
  weekTasks: TaskInstance[];
  events: SchoolEvent[];
  /** Everything waiting for a guardian, from any date. */
  queue: TaskInstance[];
  helpRequests: TaskInstance[];
  /** Completed and reverted tasks, most recent decision first. */
  history: TaskInstance[];
}

const decidedAt = (task: TaskInstance) => task.revisedAt ?? task.confirmedAt ?? task.completedAt;

/** Read model of the guardian's weekly panel. Never writes. */
export async function getGuardianBoard(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    weekStart: string;
    weekEnd: string;
    today: string;
    nowIso: string;
  },
): Promise<GuardianBoard> {
  const { familyId, actorUid, weekStart, weekEnd, today, nowIso } = params;
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, familyId, actorUid, ['GUARDIAN']);
    const [all, events, children] = await Promise.all([
      repos.tasks.listInstancesByFamilyAndDateRange(familyId, '0000-01-01', '9999-12-31'),
      repos.schoolEvents.listEventsByDateRange(familyId, weekStart, weekEnd),
      repos.families.listChildren(familyId),
    ]);
    const templates = (
      await Promise.all(
        children.map((child) => repos.tasks.listTemplatesByChild(familyId, child.id)),
      )
    ).flat();

    const weekTasks = all.filter(
      (task) => task.scheduledDate >= weekStart && task.scheduledDate <= weekEnd,
    );
    for (let date = today > weekStart ? today : weekStart; date <= weekEnd; date = nextDay(date)) {
      const existing = weekTasks.filter((task) => task.scheduledDate === date);
      weekTasks.push(...materializeTasksForDate(templates, existing, date, nowIso));
    }

    return {
      weekTasks,
      events,
      queue: all.filter((task) => task.status === 'AWAITING_CONFIRMATION'),
      helpRequests: all.filter((task) => task.status === 'HELP_REQUESTED'),
      history: all
        .filter((task) => task.status === 'COMPLETED' || task.status === 'REVISED')
        .sort((a, b) => (decidedAt(b) ?? '').localeCompare(decidedAt(a) ?? '')),
    };
  });
}
