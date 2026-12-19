import type { TaskStatus } from '@parenting-tools/domain';
import { Icon, type IconName } from './Icon';

type Tone = 'neutral' | 'done' | 'active' | 'help' | 'attention';

// Figma "Status da tarefa": pílula suave, ícone 18px + texto SemiBold 16/20 na cor do status.
// Text uses the "*-ink" tokens so it passes AA on the soft background in every theme.
const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-muted text-ink-muted',
  done: 'bg-accent-soft text-accent-ink',
  active: 'bg-primary-soft text-primary-ink',
  help: 'bg-help-soft text-help-ink',
  attention: 'bg-warning-bg text-warning-text',
};

export const TASK_STATUS_PRESENTATION: Record<
  TaskStatus,
  { label: string; icon: IconName; tone: Tone }
> = {
  PENDING: { label: 'Pendente', icon: 'timer', tone: 'attention' },
  IN_PROGRESS: { label: 'Fazendo agora', icon: 'play', tone: 'active' },
  PAUSED: { label: 'Pausada', icon: 'pause', tone: 'neutral' },
  HELP_REQUESTED: { label: 'Pediu ajuda', icon: 'help', tone: 'help' },
  SKIPPED_BY_CHOICE: { label: 'Não escolhida', icon: 'skip', tone: 'neutral' },
  EXPIRED: { label: 'Encerrada', icon: 'timer-off', tone: 'neutral' },
  AWAITING_CONFIRMATION: { label: 'Aguardando confirmação', icon: 'calendar', tone: 'active' },
  COMPLETED: { label: 'Feito', icon: 'done', tone: 'done' },
  NEEDS_REVISION: { label: 'Vamos revisar', icon: 'pencil', tone: 'attention' },
  REVISED: { label: 'Aprovação revista', icon: 'undo', tone: 'neutral' },
};

/** Status is never conveyed by color alone: every badge carries an icon and a label. */
export function StatusBadge({ status }: { status: TaskStatus }) {
  const { label, icon, tone } = TASK_STATUS_PRESENTATION[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border-[length:var(--border-width)] border-transparent px-3 py-2 text-base font-semibold leading-5 ${TONES[tone]}`}
    >
      <Icon name={icon} className="h-[1.125em] w-[1.125em]" strokeWidth={1.75} />
      {label}
    </span>
  );
}
