import type {
  DayPeriod,
  HelpRequestTag,
  SchoolEvent,
  TaskInstance,
  TaskStatus,
} from '@parenting-tools/domain';
import { isIconName, type IconName } from './ui/Icon';

export const PERIODS: Record<DayPeriod, { label: string; icon: IconName; className: string }> = {
  MORNING: { label: 'Manhã', icon: 'morning', className: 'bg-period-morning text-ink' },
  AFTERNOON: { label: 'Tarde', icon: 'afternoon', className: 'bg-period-afternoon text-ink' },
  NIGHT: { label: 'Noite', icon: 'night', className: 'bg-period-night text-on-period-night' },
};

export const HELP_TAG_LABELS: Record<HelpRequestTag, string> = {
  DID_NOT_UNDERSTAND: 'Não entendi',
  NEED_MATERIAL: 'Falta material',
  TOO_TIRED: 'Estou com cansaço',
  OTHER: 'Outra coisa',
};

export const EVENT_TYPES: Record<SchoolEvent['type'], string> = {
  EXAM: 'Prova',
  ASSIGNMENT: 'Entrega',
  EVENT: 'Evento',
};

/** "Prova · Matemática · 08:00" */
export function eventDetails(event: SchoolEvent): string {
  return [EVENT_TYPES[event.type], event.subject, event.time].filter(Boolean).join(' · ');
}

/** YYYY-MM-DD as a date in the user's time zone. */
export function parseLocalDate(value: string): Date {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function taskIcon(task: Pick<TaskInstance, 'icon'>): IconName {
  return isIconName(task.icon) ? task.icon : 'sprout';
}

/** Statuses in which the child still has something to do. */
export const ACTIONABLE: readonly TaskStatus[] = [
  'IN_PROGRESS',
  'HELP_REQUESTED',
  'PAUSED',
  'NEEDS_REVISION',
  'PENDING',
];

export function isOpen(task: TaskInstance): boolean {
  return ACTIONABLE.includes(task.status);
}

const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function formatTime(iso: string | undefined): string {
  return iso ? timeFormat.format(new Date(iso)) : '';
}

export function formatLongDate(date: Date): string {
  const text = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function greeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
