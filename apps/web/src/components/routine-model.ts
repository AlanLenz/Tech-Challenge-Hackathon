import type {
  ChoiceMode,
  ConfirmationLevel,
  DayPeriod,
  RecurrenceFrequency,
  SkillCategory,
  TaskTemplate,
} from '@parenting-tools/domain';
import type { IconName } from './ui/Icon';

export const SKILL_LABELS: Record<SkillCategory, string> = {
  ORGANIZATION: 'Organização',
  STUDIES: 'Estudos',
  SELF_CARE: 'Autocuidado',
  COEXISTENCE: 'Convivência',
};

/** Keep in sync with the mobile `TASK_EMOJI` map. */
export const TASK_ICON_OPTIONS: readonly { value: IconName; label: string }[] = [
  { value: 'sprout', label: 'Broto' },
  { value: 'bed', label: 'Cama' },
  { value: 'smile', label: 'Higiene' },
  { value: 'utensils', label: 'Refeição' },
  { value: 'shirt', label: 'Roupa' },
  { value: 'backpack', label: 'Mochila' },
  { value: 'book', label: 'Livro' },
  { value: 'blocks', label: 'Brinquedos' },
  { value: 'paw', label: 'Pet' },
  { value: 'star', label: 'Estrela' },
];

export const WEEKDAYS = [
  { value: 1, label: 'Seg' },
  { value: 2, label: 'Ter' },
  { value: 3, label: 'Qua' },
  { value: 4, label: 'Qui' },
  { value: 5, label: 'Sex' },
  { value: 6, label: 'Sáb' },
  { value: 0, label: 'Dom' },
] as const;

export interface StepDraft {
  id: string;
  title: string;
}

/** What differs between the options of a choice block. */
export interface OptionDraft {
  templateId: string;
  title: string;
  description: string;
  icon: string;
  skillCategory: SkillCategory;
  steps: StepDraft[];
}

export interface TaskDraft {
  childId: string;
  choiceMode: ChoiceMode;
  choiceGroupId: string;
  /** One entry for a task, three for a "pick 1 of 3" block. */
  options: OptionDraft[];
  frequency: RecurrenceFrequency;
  daysOfWeek: number[];
  startDate: string;
  endDate: string;
  period: DayPeriod;
  scheduledTime: string;
  timerMinutes: string;
  confirmationLevel: ConfirmationLevel;
  points: string;
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function emptyOption(): OptionDraft {
  return {
    templateId: newId('tpl'),
    title: '',
    description: '',
    icon: 'sprout',
    skillCategory: 'ORGANIZATION',
    steps: [],
  };
}

export function newTaskDraft(childId: string, today: string): TaskDraft {
  return {
    childId,
    choiceMode: 'NONE',
    choiceGroupId: newId('grp'),
    options: [emptyOption()],
    frequency: 'DAILY',
    daysOfWeek: [1, 2, 3, 4, 5],
    startDate: today,
    endDate: '',
    period: 'MORNING',
    scheduledTime: '',
    timerMinutes: '',
    confirmationLevel: 'AUTO',
    points: '10',
  };
}

export function withChoiceMode(draft: TaskDraft, choiceMode: ChoiceMode): TaskDraft {
  const options = [...draft.options];
  while (choiceMode === 'PICK_ONE_OF_THREE' && options.length < 3) options.push(emptyOption());
  return { ...draft, choiceMode, options };
}

/** `templates` is a single task or the options of one choice block. */
export function draftFromTemplates(templates: readonly TaskTemplate[]): TaskDraft {
  const first = templates[0]!;
  const draft: TaskDraft = {
    childId: first.childId,
    choiceMode: first.choiceMode,
    choiceGroupId: first.choiceGroupId ?? newId('grp'),
    options: templates.map((template) => ({
      templateId: template.id,
      title: template.title,
      description: template.description ?? '',
      icon: template.icon,
      skillCategory: template.skillCategory,
      steps: [...template.steps]
        .sort((a, b) => a.order - b.order)
        .map((step) => ({ id: step.id, title: step.title })),
    })),
    frequency: first.recurrence.frequency,
    daysOfWeek: first.recurrence.daysOfWeek ?? [1, 2, 3, 4, 5],
    startDate: first.recurrence.startDate,
    endDate: first.recurrence.endDate ?? '',
    period: first.period,
    scheduledTime: first.scheduledTime ?? '',
    timerMinutes: first.timerMinutes ? String(first.timerMinutes) : '',
    confirmationLevel: first.confirmationLevel,
    points: String(first.points),
  };
  // A block missing an option (legacy data) gets an empty one to fill in.
  return withChoiceMode(draft, draft.choiceMode);
}

function visibleOptions(draft: TaskDraft): OptionDraft[] {
  return draft.choiceMode === 'PICK_ONE_OF_THREE' ? draft.options : draft.options.slice(0, 1);
}

/** First problem found, in words a parent understands, or null. */
export function validateDraft(draft: TaskDraft, today: string, isNew: boolean): string | null {
  if (!draft.childId) return 'Escolha a criança.';
  const options = visibleOptions(draft);
  if (options.some((option) => !option.title.trim())) {
    return options.length > 1 ? 'Dê um título para as 3 opções.' : 'Informe o título da tarefa.';
  }
  if (options.some((option) => option.steps.some((step) => !step.title.trim()))) {
    return 'Há uma etapa sem texto. Preencha ou remova.';
  }
  const points = Number(draft.points);
  if (draft.points.trim() === '' || !Number.isInteger(points) || points < 0 || points > 10000) {
    return 'Os pontos precisam ser um número inteiro de 0 a 10000.';
  }
  if (draft.timerMinutes.trim()) {
    const minutes = Number(draft.timerMinutes);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 480) {
      return 'O temporizador vai de 1 a 480 minutos.';
    }
  }
  if (!draft.startDate) return 'Informe a data.';
  if (isNew && draft.frequency === 'ONCE' && draft.startDate < today) {
    return 'Escolha hoje ou uma data futura.';
  }
  if (draft.frequency === 'WEEKLY' && draft.daysOfWeek.length === 0) {
    return 'Escolha pelo menos um dia da semana.';
  }
  if (draft.frequency !== 'ONCE' && draft.endDate && draft.endDate < draft.startDate) {
    return 'A data final não pode ser antes do início.';
  }
  return null;
}

/** Call after `validateDraft`. Authorship and timestamps are settled by the use case. */
export function templatesFromDraft(
  draft: TaskDraft,
  familyId: string,
  actorUid: string,
  nowIso: string,
): TaskTemplate[] {
  return visibleOptions(draft).map((option) => ({
    id: option.templateId,
    familyId,
    childId: draft.childId,
    title: option.title.trim(),
    ...(option.description.trim() ? { description: option.description.trim() } : {}),
    icon: option.icon,
    skillCategory: option.skillCategory,
    steps: option.steps.map((step, order) => ({ id: step.id, title: step.title.trim(), order })),
    recurrence: {
      frequency: draft.frequency,
      startDate: draft.startDate,
      ...(draft.frequency === 'WEEKLY' ? { daysOfWeek: [...draft.daysOfWeek].sort() } : {}),
      ...(draft.frequency !== 'ONCE' && draft.endDate ? { endDate: draft.endDate } : {}),
    },
    period: draft.period,
    ...(draft.scheduledTime ? { scheduledTime: draft.scheduledTime } : {}),
    ...(draft.timerMinutes.trim() ? { timerMinutes: Number(draft.timerMinutes) } : {}),
    confirmationLevel: draft.confirmationLevel,
    points: Number(draft.points),
    choiceMode: draft.choiceMode,
    ...(draft.choiceMode === 'PICK_ONE_OF_THREE' ? { choiceGroupId: draft.choiceGroupId } : {}),
    active: true,
    createdBy: actorUid,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

/** Groups the options of each choice block; other tasks stay alone. */
export function groupTemplates(templates: readonly TaskTemplate[]): TaskTemplate[][] {
  const groups = new Map<string, TaskTemplate[]>();
  for (const template of templates) {
    const key =
      template.choiceMode === 'PICK_ONE_OF_THREE' && template.choiceGroupId
        ? `${template.childId}:${template.choiceGroupId}`
        : template.id;
    groups.set(key, [...(groups.get(key) ?? []), template]);
  }
  return [...groups.values()];
}

const shortDate = (value: string) => value.split('-').reverse().slice(0, 2).join('/');

export function describeRecurrence({ recurrence }: TaskTemplate): string {
  if (recurrence.frequency === 'ONCE') return `Uma vez, em ${shortDate(recurrence.startDate)}`;
  const days =
    recurrence.frequency === 'DAILY'
      ? 'Todos os dias'
      : WEEKDAYS.filter((day) => recurrence.daysOfWeek?.includes(day.value))
          .map((day) => day.label)
          .join(', ');
  return recurrence.endDate ? `${days} até ${shortDate(recurrence.endDate)}` : days;
}
