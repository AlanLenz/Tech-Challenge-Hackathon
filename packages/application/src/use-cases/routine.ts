import {
  applyTemplateUpdateToFuturePendingInstances,
  EntityNotFoundError,
  materializeTasksForDate,
  shouldTemplateRunOnDate,
  type TaskInstance,
  type TaskTemplate,
  type TransactionRunner,
  type UnitOfWorkRepositories,
  ValidationError,
} from '@parenting-tools/domain';
import { requireFamilyMember } from '../helpers/authorization.js';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Same limits as `firestore.rules`, so invalid data fails with a clear error in every adapter. */
function validateTemplate(template: TaskTemplate): void {
  const { recurrence, points, timerMinutes } = template;
  if (!template.title.trim() || template.title.length > 200) {
    throw new ValidationError('Task title is required (max 200 characters).');
  }
  if ((template.description?.length ?? 0) > 1000) {
    throw new ValidationError('Task description is too long.');
  }
  if (!Number.isInteger(points) || points < 0 || points > 10000) {
    throw new ValidationError('Task points must be an integer between 0 and 10000.');
  }
  if (
    timerMinutes !== undefined &&
    (!Number.isInteger(timerMinutes) || timerMinutes < 1 || timerMinutes > 480)
  ) {
    throw new ValidationError('Timer must be an integer between 1 and 480 minutes.');
  }
  if (template.steps.length > 30 || template.steps.some((step) => !step.title.trim())) {
    throw new ValidationError('Steps need a title (max 30 steps).');
  }
  if (!DATE_ONLY.test(recurrence.startDate)) {
    throw new ValidationError('Recurrence start date is required.');
  }
  if (recurrence.endDate && recurrence.endDate < recurrence.startDate) {
    throw new ValidationError('Recurrence cannot end before it starts.');
  }
  if (recurrence.frequency === 'WEEKLY' && !recurrence.daysOfWeek?.length) {
    throw new ValidationError('Weekly recurrence needs at least one day.');
  }
}

/** A task is one template; a "pick 1 of 3" block is exactly three sharing child and group. */
function validateActivity(templates: readonly TaskTemplate[]): void {
  const [first] = templates;
  if (!first) throw new ValidationError('At least one task is required.');
  templates.forEach(validateTemplate);

  const isBlock = templates.some((t) => t.choiceMode === 'PICK_ONE_OF_THREE');
  const validBlock =
    templates.length === 3 &&
    Boolean(first.choiceGroupId) &&
    templates.every(
      (t) =>
        t.choiceMode === 'PICK_ONE_OF_THREE' &&
        t.choiceGroupId === first.choiceGroupId &&
        t.childId === first.childId,
    );
  if (isBlock ? !validBlock : templates.length !== 1) {
    throw new ValidationError('A choice block needs exactly 3 options of the same child.');
  }
}

async function loadTemplates(
  repos: UnitOfWorkRepositories,
  familyId: string,
  templateIds: readonly string[],
): Promise<Map<string, TaskTemplate>> {
  const found = new Map<string, TaskTemplate>();
  for (const id of new Set(templateIds)) {
    const template = await repos.tasks.getTemplate(familyId, id);
    if (template) found.set(id, template);
  }
  return found;
}

/** Not-yet-started occurrences from today on. Everything else is history and is never touched. */
async function listUpcomingPending(
  repos: UnitOfWorkRepositories,
  template: TaskTemplate,
  todayStr: string,
): Promise<TaskInstance[]> {
  const instances = await repos.tasks.listInstancesByTemplate(template.familyId, template.id);
  return instances.filter((i) => i.status === 'PENDING' && i.scheduledDate >= todayStr);
}

/**
 * Creates or edits a task (or a 3-option choice block). Edits reach only PENDING occurrences from
 * `todayStr` on: they are rewritten, or removed when the new recurrence no longer includes their
 * date. Today's occurrence is materialized right away. Moving a task to another child retires the
 * old template and creates a new one, so the first child keeps their history.
 */
export async function saveTaskActivity(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    templates: readonly TaskTemplate[];
    /** Templates being edited; any that are not saved again are retired. */
    replaceTemplateIds?: readonly string[];
    todayStr: string;
    nowIso: string;
  },
): Promise<TaskTemplate[]> {
  const { familyId, actorUid, templates, todayStr, nowIso } = params;
  validateActivity(templates);
  if (templates.some((t) => t.familyId !== familyId)) {
    throw new ValidationError('Task belongs to another family.');
  }
  const childId = templates[0]!.childId;

  return tx.runInTransaction(async (repos) => {
    // Phase 1: every read happens before the first write (Firestore transactions require it).
    await requireFamilyMember(repos, familyId, actorUid, ['GUARDIAN']);
    if (!(await repos.families.getChild(familyId, childId))) {
      throw new EntityNotFoundError('ChildProfile', childId);
    }
    const existing = await loadTemplates(repos, familyId, [
      ...templates.map((t) => t.id),
      ...(params.replaceTemplateIds ?? []),
    ]);

    const saved = templates.map((template): TaskTemplate => {
      const previous = existing.get(template.id);
      const moved = previous !== undefined && previous.childId !== childId;
      return {
        ...template,
        id: moved ? `${template.id}-${Date.parse(nowIso).toString(36)}` : template.id,
        active: true,
        createdBy: (!moved && previous?.createdBy) || actorUid,
        createdAt: (!moved && previous?.createdAt) || nowIso,
        updatedAt: nowIso,
      };
    });
    const savedIds = new Set(saved.map((t) => t.id));
    const retired = [...existing.values()]
      .filter((t) => !savedIds.has(t.id))
      .map((t) => ({ ...t, active: false, updatedAt: nowIso }));

    const toSave: TaskInstance[] = [];
    const toDelete: TaskInstance[] = [];
    for (const template of retired) {
      toDelete.push(...(await listUpcomingPending(repos, template, todayStr)));
    }
    for (const template of saved) {
      if (!existing.has(template.id)) continue;
      const pending = await listUpcomingPending(repos, template, todayStr);
      for (const instance of applyTemplateUpdateToFuturePendingInstances(
        template,
        pending,
        todayStr,
        nowIso,
      )) {
        const stillRuns = shouldTemplateRunOnDate(template, instance.scheduledDate);
        (stillRuns ? toSave : toDelete).push(instance);
      }
    }

    const today = await repos.tasks.listInstancesByChildAndDate(familyId, childId, todayStr);
    // Once the child has acted on an option, adding options today would reopen the choice.
    const alreadyChose = today.some(
      (i) => savedIds.has(i.templateId) && i.choiceGroupId && i.status !== 'PENDING',
    );
    if (!alreadyChose) {
      const nextOrder = Math.max(-1, ...today.map((i) => i.orderIndex)) + 1;
      materializeTasksForDate(saved, today, todayStr, nowIso).forEach((instance, index) => {
        toSave.push({ ...instance, orderIndex: nextOrder + index });
      });
    }

    // Phase 2: writes.
    for (const template of [...saved, ...retired]) await repos.tasks.upsertTemplate(template);
    if (toSave.length > 0) await repos.tasks.saveInstances(toSave);
    for (const instance of toDelete) await repos.tasks.deleteInstance(familyId, instance.id);

    return saved;
  });
}

/**
 * "Excluir" in the UI: the template is deactivated (kept for history) and its not-yet-started
 * occurrences are removed.
 */
export async function retireTaskTemplates(
  tx: TransactionRunner,
  params: {
    familyId: string;
    actorUid: string;
    templateIds: readonly string[];
    todayStr: string;
    nowIso: string;
  },
): Promise<void> {
  const { familyId, actorUid, todayStr, nowIso } = params;
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, familyId, actorUid, ['GUARDIAN']);
    const templates = [...(await loadTemplates(repos, familyId, params.templateIds)).values()];
    const pending: TaskInstance[] = [];
    for (const template of templates) {
      pending.push(...(await listUpcomingPending(repos, template, todayStr)));
    }
    for (const template of templates) {
      await repos.tasks.upsertTemplate({ ...template, active: false, updatedAt: nowIso });
    }
    for (const instance of pending) await repos.tasks.deleteInstance(familyId, instance.id);
  });
}

/** Active templates of every child in the family. */
export async function listTaskTemplates(
  tx: TransactionRunner,
  params: { familyId: string; actorUid: string },
): Promise<TaskTemplate[]> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, params.familyId, params.actorUid, ['GUARDIAN']);
    const children = await repos.families.listChildren(params.familyId);
    const perChild = await Promise.all(
      children.map((child) => repos.tasks.listTemplatesByChild(params.familyId, child.id)),
    );
    return perChild.flat().filter((template) => template.active);
  });
}
