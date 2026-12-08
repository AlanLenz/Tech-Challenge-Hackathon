import type { TaskInstance, TaskTemplate } from '../entities/task.js';

/**
 * Parses YYYY-MM-DD in UTC to obtain day-of-week reliably without host timezone drift.
 */
export function getDayOfWeekUtc(dateStr: string): number {
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function shouldTemplateRunOnDate(template: TaskTemplate, dateStr: string): boolean {
  if (!template.active) return false;
  const { recurrence } = template;
  if (dateStr < recurrence.startDate) return false;
  if (recurrence.endDate && dateStr > recurrence.endDate) return false;

  switch (recurrence.frequency) {
    case 'ONCE':
      return dateStr === recurrence.startDate;
    case 'DAILY':
      return true;
    case 'WEEKLY': {
      const dow = getDayOfWeekUtc(dateStr);
      return (recurrence.daysOfWeek ?? []).includes(dow);
    }
  }
}

export function buildDeterministicInstanceId(templateId: string, dateStr: string): string {
  return `${templateId}_${dateStr}`;
}

/**
 * Materializes missing TaskInstances for a given date from active templates (Scenario A).
 * Existing instances for the date are never overwritten.
 */
export function materializeTasksForDate(
  templates: readonly TaskTemplate[],
  existingInstances: readonly TaskInstance[],
  dateStr: string,
  nowIso: string,
): TaskInstance[] {
  const existingIds = new Set(existingInstances.map((item) => item.id));
  const created: TaskInstance[] = [];

  for (let index = 0; index < templates.length; index += 1) {
    const template = templates[index]!;
    if (!shouldTemplateRunOnDate(template, dateStr)) continue;

    const id = buildDeterministicInstanceId(template.id, dateStr);
    if (existingIds.has(id)) continue;

    created.push({
      id,
      familyId: template.familyId,
      templateId: template.id,
      childId: template.childId,
      scheduledDate: dateStr,
      period: template.period,
      ...(template.scheduledTime ? { scheduledTime: template.scheduledTime } : {}),
      orderIndex: index,
      title: template.title,
      ...(template.description ? { description: template.description } : {}),
      icon: template.icon,
      skillCategory: template.skillCategory,
      steps: template.steps.map((step) => ({ ...step, completed: false })),
      ...(template.timerMinutes !== undefined ? { timerMinutes: template.timerMinutes } : {}),
      confirmationLevel: template.confirmationLevel,
      points: template.points,
      choiceMode: template.choiceMode,
      ...(template.choiceGroupId ? { choiceGroupId: template.choiceGroupId } : {}),
      status: 'PENDING',
      hadHelpRequest: false,
      helpRequests: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return created;
}

/**
 * Scenario A: Editing a TaskTemplate updates ONLY future instances still in PENDING status,
 * preserving 100% of past or already-started/completed history.
 */
export function applyTemplateUpdateToFuturePendingInstances(
  updatedTemplate: TaskTemplate,
  instances: readonly TaskInstance[],
  fromDateStr: string,
  nowIso: string,
): TaskInstance[] {
  return instances
    .filter(
      (instance) =>
        instance.templateId === updatedTemplate.id &&
        instance.scheduledDate >= fromDateStr &&
        instance.status === 'PENDING',
    )
    .map((instance) => ({
      ...instance,
      period: updatedTemplate.period,
      ...(updatedTemplate.scheduledTime
        ? { scheduledTime: updatedTemplate.scheduledTime }
        : { scheduledTime: undefined }),
      title: updatedTemplate.title,
      ...(updatedTemplate.description
        ? { description: updatedTemplate.description }
        : { description: undefined }),
      icon: updatedTemplate.icon,
      skillCategory: updatedTemplate.skillCategory,
      steps: updatedTemplate.steps.map((step) => ({ ...step, completed: false })),
      ...(updatedTemplate.timerMinutes !== undefined
        ? { timerMinutes: updatedTemplate.timerMinutes }
        : { timerMinutes: undefined }),
      confirmationLevel: updatedTemplate.confirmationLevel,
      points: updatedTemplate.points,
      choiceMode: updatedTemplate.choiceMode,
      ...(updatedTemplate.choiceGroupId
        ? { choiceGroupId: updatedTemplate.choiceGroupId }
        : { choiceGroupId: undefined }),
      updatedAt: nowIso,
    }));
}
