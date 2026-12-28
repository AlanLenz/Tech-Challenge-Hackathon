import type { DayPeriod, SchoolEvent, TaskInstance, TaskStatus } from '@parenting-tools/domain';

export const MEU_DIA_PERIOD_ORDER: readonly DayPeriod[] = ['MORNING', 'AFTERNOON', 'NIGHT'];

export const PERIOD_LABELS: Record<DayPeriod, { label: string; symbol: string }> = {
  MORNING: { label: 'Manhã', symbol: '☀' },
  AFTERNOON: { label: 'Tarde', symbol: '⛅' },
  NIGHT: { label: 'Noite', symbol: '🌙' },
};

const OPEN_STATUSES: readonly TaskStatus[] = [
  'IN_PROGRESS',
  'HELP_REQUESTED',
  'PAUSED',
  'NEEDS_REVISION',
  'PENDING',
];

export function isTaskOpen(task: Pick<TaskInstance, 'status'>): boolean {
  return OPEN_STATUSES.includes(task.status);
}

export function resolveEventPeriod(event: Pick<SchoolEvent, 'time'>): DayPeriod {
  if (!event.time) return 'MORNING';
  const hour = Number(event.time.split(':')[0] ?? '8');
  if (!Number.isFinite(hour) || hour < 12) return 'MORNING';
  if (hour < 18) return 'AFTERNOON';
  return 'NIGHT';
}

export interface MeuDiaShiftSection {
  period: DayPeriod;
  label: string;
  symbol: string;
  tasks: TaskInstance[];
  schoolEvents: SchoolEvent[];
}

export interface MeuDiaModel {
  featuredTask: TaskInstance | null;
  positionIndex: number;
  totalTasks: number;
  completedCount: number;
  canGoPrevious: boolean;
  canGoNext: boolean;
  showSecondaryMetrics: boolean;
  showFullTimeline: boolean;
  sections: MeuDiaShiftSection[];
  todaySchoolReminder: SchoolEvent | null;
  upcomingSchoolEvents: SchoolEvent[];
}

export function buildMeuDiaModel(params: {
  tasks: readonly TaskInstance[];
  schoolEvents: readonly SchoolEvent[];
  todayDateStr: string;
  selectedTaskId?: string | null;
  simpleMode: boolean;
}): MeuDiaModel {
  const { tasks, schoolEvents, todayDateStr, selectedTaskId, simpleMode } = params;

  const featuredTask =
    (selectedTaskId ? tasks.find((task) => task.id === selectedTaskId) : undefined) ??
    tasks.find((task) => task.status === 'IN_PROGRESS') ??
    tasks.find(isTaskOpen) ??
    tasks[0] ??
    null;

  const positionIndex = featuredTask ? tasks.indexOf(featuredTask) : 0;
  const completedCount = tasks.filter((task) => task.status === 'COMPLETED').length;

  const todayEvents = schoolEvents.filter((event) => event.date === todayDateStr);
  const upcomingSchoolEvents = schoolEvents.filter((event) => event.date > todayDateStr);

  const sections: MeuDiaShiftSection[] = MEU_DIA_PERIOD_ORDER.map((period) => ({
    period,
    label: PERIOD_LABELS[period].label,
    symbol: PERIOD_LABELS[period].symbol,
    tasks: tasks.filter((task) => task.period === period),
    schoolEvents: todayEvents.filter((event) => resolveEventPeriod(event) === period),
  }));

  return {
    featuredTask,
    positionIndex,
    totalTasks: tasks.length,
    completedCount,
    canGoPrevious: positionIndex > 0,
    canGoNext: positionIndex < tasks.length - 1,
    showSecondaryMetrics: !simpleMode,
    showFullTimeline: !simpleMode,
    sections,
    todaySchoolReminder: todayEvents[0] ?? upcomingSchoolEvents[0] ?? null,
    upcomingSchoolEvents,
  };
}
