'use client';

import { useEffect, useId, useRef, useState, type Ref } from 'react';
import {
  chooseTaskOption,
  completeTask,
  pauseTask,
  requestTaskHelp,
  startOrResumeTask,
} from '@parenting-tools/application';
import type {
  DayPeriod,
  HelpRequestTag,
  InMemoryStore,
  SchoolEvent,
  TaskInstance,
} from '@parenting-tools/domain';
import { useAccessibility } from '@/accessibility/AccessibilityProvider';
import { toLocalDate, type ActiveProfile } from '@/demo/demo-family';
import { HelpRequestModal } from './HelpRequestModal';
import {
  eventDetails,
  formatLongDate,
  greeting,
  isOpen,
  parseLocalDate,
  PERIODS,
  pluralize,
  taskIcon,
} from './task-presentation';
import { Button } from './ui/Button';
import { FeedbackMessage, type Feedback } from './ui/FeedbackMessage';
import { Icon } from './ui/Icon';
import { StatusBadge } from './ui/StatusBadge';
import { useFamilyBoard, type ActionParams } from './useFamilyBoard';

const PERIOD_ORDER: readonly DayPeriod[] = ['MORNING', 'AFTERNOON', 'NIGHT'];

function currentPeriod(date: Date): DayPeriod {
  const hour = date.getHours();
  if (hour < 12) return 'MORNING';
  if (hour < 18) return 'AFTERNOON';
  return 'NIGHT';
}

function PeriodChip({ period, now }: { period: DayPeriod; now: boolean }) {
  const { label, icon, className } = PERIODS[period];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-semibold leading-5 ${className}`}
    >
      <Icon name={icon} className="h-[1.125em] w-[1.125em]" />
      {now ? `${label} · agora` : label}
    </span>
  );
}

const eventDateFormat = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
});

/** School commitments share the timeline with tasks, but have nothing to "do" here. */
function EventItem({ event, showDate }: { event: SchoolEvent; showDate?: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-md border-[length:var(--border-width)] border-border bg-surface p-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-primary-soft text-primary-ink">
        <Icon name="school" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-5 text-ink">{event.title}</p>
        <p className="text-sm text-ink-muted">
          {showDate ? `${eventDateFormat.format(parseLocalDate(event.date))} · ` : ''}
          {eventDetails(event)}
        </p>
      </div>
    </li>
  );
}

function eventPeriod(event: SchoolEvent): DayPeriod | null {
  return event.time ? currentPeriod(new Date(`${event.date}T${event.time}`)) : null;
}

interface FeaturedActions {
  start: () => void;
  complete: () => void;
  pause: () => void;
  help: () => void;
}

/** Figma "Card de tarefa · Criança": uma atividade em destaque, com um único caminho claro. */
function FeaturedTaskCard({
  task,
  titleRef,
  actions,
}: {
  task: TaskInstance;
  titleRef: Ref<HTMLHeadingElement>;
  actions: FeaturedActions;
}) {
  const headingId = useId();
  const { status } = task;
  const canStart = status === 'PENDING';
  const canResume = ['PAUSED', 'HELP_REQUESTED', 'NEEDS_REVISION'].includes(status);

  return (
    <article
      aria-labelledby={headingId}
      className="flex w-full flex-col items-center gap-4 rounded-lg border-2 border-border bg-surface p-6 text-center shadow-card"
    >
      <div className="flex flex-wrap justify-center gap-2">
        <PeriodChip period={task.period} now={task.period === currentPeriod(new Date())} />
        <StatusBadge status={status} />
      </div>
      {task.choiceMode === 'PICK_ONE_OF_THREE' && canStart ? (
        <p className="font-semibold text-primary-ink">Eu escolho: comece só uma das 3 opções.</p>
      ) : null}
      <div className="flex h-[7.5rem] w-[7.5rem] items-center justify-center rounded-full bg-accent-soft text-accent-ink">
        <Icon name={taskIcon(task)} className="h-[3.75rem] w-[3.75rem]" strokeWidth={2.25} />
      </div>
      <h3
        id={headingId}
        ref={titleRef}
        tabIndex={-1}
        className="font-display text-[1.75rem] font-extrabold leading-9 text-ink"
      >
        {task.title}
      </h3>
      {status === 'NEEDS_REVISION' && task.revisionNote ? (
        <p className="rounded-md bg-warning-bg px-4 py-3 font-semibold text-warning-text">
          Pedido de ajuste: {task.revisionNote}
        </p>
      ) : null}
      <p className="flex items-center gap-1.5 text-ink-muted">
        <Icon name="star" className="h-[1.125em] w-[1.125em] text-achievement-text" />
        {pluralize(task.points, 'ponto', 'pontos')}
      </p>

      <div className="flex w-full flex-col gap-3">
        {canStart || canResume ? (
          <Button variant="accent" size="child" icon="play" onClick={actions.start}>
            {canStart ? 'Começar' : 'Continuar'}
          </Button>
        ) : null}
        {status === 'IN_PROGRESS' ? (
          <>
            <Button variant="accent" size="child" icon="done" onClick={actions.complete}>
              Terminei!
            </Button>
            <Button variant="help" size="child" icon="help" onClick={actions.help}>
              Preciso de ajuda
            </Button>
            <Button size="child" icon="pause" onClick={actions.pause}>
              Pausar
            </Button>
          </>
        ) : null}
        {!isOpen(task) ? (
          <p className="rounded-md bg-surface-muted px-4 py-3 text-ink">
            {status === 'AWAITING_CONFIRMATION'
              ? 'Você já fez esta! Agora é só esperar a confirmação.'
              : status === 'SKIPPED_BY_CHOICE'
                ? 'Você escolheu outra opção. Tudo certo!'
                : 'Esta já está concluída.'}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export function ChildDay({ store, profile }: { store: InMemoryStore; profile: ActiveProfile }) {
  const { preferences } = useAccessibility();
  const { data, feedback, run } = useFamilyBoard(store, profile);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [helpTask, setHelpTask] = useState<TaskInstance | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [focusRequest, setFocusRequest] = useState(0);

  // The pressed button disappears when the status changes; keep focus on the task title.
  useEffect(() => {
    if (focusRequest > 0) titleRef.current?.focus();
  }, [focusRequest]);

  if (!data) {
    return <p className="text-ink-muted">Carregando seu dia…</p>;
  }

  const { tasks, events } = data;
  const today = toLocalDate(new Date());
  const todayEvents = events.filter((event) => event.date === today);
  const allDayEvents = todayEvents.filter((event) => !event.time);
  const laterEvents = events.filter((event) => event.date > today);
  const featured =
    tasks.find((task) => task.id === selectedId) ??
    tasks.find((task) => task.status === 'IN_PROGRESS') ??
    tasks.find(isOpen) ??
    tasks[0];
  const position = featured ? tasks.indexOf(featured) : 0;
  const counted = tasks.filter((task) => task.status !== 'SKIPPED_BY_CHOICE');
  const doneCount = counted.filter((task) => !isOpen(task)).length;

  const act = (
    task: TaskInstance,
    action: (params: ActionParams) => Promise<unknown>,
    describe: (updated: TaskInstance | undefined) => Feedback,
  ) => {
    setSelectedId(task.id);
    void run([task.id], action, (updated) => describe(updated[0])).then(() =>
      setFocusRequest((value) => value + 1),
    );
  };

  const show = (task: TaskInstance) => {
    setSelectedId(task.id);
    setFocusRequest((value) => value + 1);
  };

  const actionsFor = (task: TaskInstance): FeaturedActions => ({
    start: () =>
      act(
        task,
        (params) =>
          task.choiceMode === 'PICK_ONE_OF_THREE' && task.status === 'PENDING'
            ? chooseTaskOption(store, {
                ...params,
                chosenInstanceId: params.instanceId,
                startImmediately: true,
              })
            : startOrResumeTask(store, params),
        () => ({ tone: 'info', message: `Bora! "${task.title}" começou.` }),
      ),
    complete: () =>
      act(
        task,
        (params) => completeTask(store, params),
        (updated) =>
          updated?.status === 'AWAITING_CONFIRMATION'
            ? { tone: 'success', message: 'Enviado! A Ana vai confirmar.' }
            : { tone: 'success', message: `Feito! Você ganhou ${task.points} pontos.` },
      ),
    pause: () =>
      act(
        task,
        (params) => pauseTask(store, params),
        () => ({ tone: 'info', message: 'Pausada. Continue quando quiser.' }),
      ),
    help: () => setHelpTask(task),
  });

  const submitHelp = (tag: HelpRequestTag, message: string) => {
    if (!helpTask) return;
    setHelpTask(null);
    act(
      helpTask,
      (params) => requestTaskHelp(store, { ...params, tag, ...(message ? { message } : {}) }),
      () => ({ tone: 'help', message: 'Pedido enviado! A Ana já foi avisada.' }),
    );
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-[2rem] font-extrabold leading-10 text-ink">
          {greeting(new Date())}, {profile.name}!
        </h1>
        <p className="text-ink-muted">
          {formatLongDate(new Date())}
          {preferences.simpleMode
            ? null
            : ` · ${doneCount} de ${pluralize(counted.length, 'atividade', 'atividades')} feitas`}
        </p>
      </div>

      <FeedbackMessage feedback={feedback} />

      <div
        className={
          preferences.simpleMode
            ? 'mx-auto max-w-md space-y-4'
            : 'grid items-start gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]'
        }
      >
        <section aria-labelledby="agora-heading" className="space-y-4">
          <h2 id="agora-heading" className="font-display text-2xl font-bold leading-8 text-ink">
            Agora
          </h2>
          {featured ? (
            <FeaturedTaskCard task={featured} titleRef={titleRef} actions={actionsFor(featured)} />
          ) : (
            <p className="text-ink-muted">Nada para hoje. Aproveite!</p>
          )}

          {preferences.simpleMode && tasks.length > 1 ? (
            <nav
              aria-label="Trocar de atividade"
              className="flex items-center justify-between gap-3"
            >
              <Button
                size="child"
                onClick={() => show(tasks[position - 1]!)}
                disabled={position === 0}
              >
                Anterior
              </Button>
              <p className="font-semibold text-ink">
                {position + 1} de {tasks.length}
              </p>
              <Button
                size="child"
                onClick={() => show(tasks[position + 1]!)}
                disabled={position === tasks.length - 1}
              >
                Próxima
              </Button>
            </nav>
          ) : null}
        </section>

        {preferences.simpleMode ? null : (
          <section aria-labelledby="linha-heading" className="space-y-4">
            <h2 id="linha-heading" className="font-display text-2xl font-bold leading-8 text-ink">
              Minha linha do tempo
            </h2>
            {allDayEvents.length > 0 ? (
              <div className="space-y-3">
                <h3 className="font-semibold text-ink">Hoje na escola</h3>
                <ul className="space-y-3">
                  {allDayEvents.map((event) => (
                    <EventItem key={event.id} event={event} />
                  ))}
                </ul>
              </div>
            ) : null}
            {PERIOD_ORDER.map((period) => {
              const items = tasks.filter((task) => task.period === period);
              const periodEvents = todayEvents.filter((event) => eventPeriod(event) === period);
              if (items.length === 0 && periodEvents.length === 0) return null;
              return (
                <div key={period} className="space-y-3">
                  <h3>
                    <PeriodChip period={period} now={period === currentPeriod(new Date())} />
                  </h3>
                  <ul className="space-y-3">
                    {periodEvents.map((event) => (
                      <EventItem key={event.id} event={event} />
                    ))}
                    {items.map((task) => (
                      <li
                        key={task.id}
                        className={`flex flex-wrap items-center gap-4 rounded-md border-[length:var(--border-width)] bg-surface p-4 ${
                          task.id === featured?.id ? 'border-accent' : 'border-border'
                        }`}
                      >
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-accent-soft text-accent-ink">
                          <Icon name={taskIcon(task)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold leading-5 text-ink">{task.title}</p>
                          <p className="text-sm text-ink-muted">
                            {pluralize(task.points, 'ponto', 'pontos')}
                          </p>
                        </div>
                        <StatusBadge status={task.status} />
                        {task.id !== featured?.id && isOpen(task) ? (
                          <Button onClick={() => show(task)}>
                            Fazer agora<span className="sr-only"> {task.title}</span>
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            {laterEvents.length > 0 ? (
              <div className="space-y-3">
                <h3 className="font-semibold text-ink">Próximos dias na escola</h3>
                <ul className="space-y-3">
                  {laterEvents.map((event) => (
                    <EventItem key={event.id} event={event} showDate />
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        )}
      </div>

      {helpTask ? (
        <HelpRequestModal
          taskTitle={helpTask.title}
          onClose={() => setHelpTask(null)}
          onSubmit={submitHelp}
        />
      ) : null}
    </div>
  );
}
