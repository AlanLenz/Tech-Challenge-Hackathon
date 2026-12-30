'use client';

import { useCallback, useRef, useState } from 'react';
import {
  confirmTask,
  getGuardianBoard,
  requestTaskRevision,
  revertCompletedTask,
} from '@parenting-tools/application';
import type {
  ChildProfile,
  FamilyMember,
  InMemoryStore,
  TaskInstance,
  TaskStatus,
} from '@parenting-tools/domain';
import { useAccessibility } from '@/accessibility/AccessibilityProvider';
import { addDays, toLocalDate, type ActiveProfile } from '@/demo/demo-family';
import { familyNames } from './family-names';
import {
  eventDetails,
  formatLongDate,
  formatTime,
  HELP_TAG_LABELS,
  isOpen,
  parseLocalDate,
  PERIODS,
  pluralize,
  taskIcon,
} from './task-presentation';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { ChildFilter } from './ui/ChildFilter';
import { FeedbackMessage } from './ui/FeedbackMessage';
import { Icon } from './ui/Icon';
import { NoteDialog, type NoteRequest } from './ui/NoteDialog';
import { StatusBadge } from './ui/StatusBadge';
import { useGuardianAction } from './useGuardianAction';

const HISTORY_PAGE = 6;

const weekdayFormat = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
const dayFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });
const fullDateFormat = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

function listNames(list: readonly string[]): string {
  if (list.length < 2) return list[0] ?? 'sua família';
  return `${list.slice(0, -1).join(', ')} e ${list.at(-1)}`;
}

/** Monday of the week `offset` weeks away from today's. */
function weekStartDate(offset: number): Date {
  const now = new Date();
  return addDays(now, -((now.getDay() + 6) % 7) + offset * 7);
}

/** "hoje 08:30" or "28/12 08:30". */
function when(iso: string | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  const today = toLocalDate(date) === toLocalDate(new Date());
  return `${today ? 'hoje' : dayFormat.format(date)} ${formatTime(iso)}`;
}

function TaskIconBox({ task }: { task: TaskInstance }) {
  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-accent-soft text-accent-ink">
      <Icon name={taskIcon(task)} />
    </span>
  );
}

function StatCard({
  status,
  value,
  caption,
}: {
  status: TaskStatus;
  value: number;
  caption: string;
}) {
  return (
    <li className="flex flex-col items-start gap-2 rounded-[20px] border-[length:var(--border-width)] border-border bg-surface p-6">
      <StatusBadge status={status} />
      <p className="font-display text-[2.5rem] font-extrabold leading-[3rem] text-ink">{value}</p>
      <p className="text-sm text-ink-muted">{caption}</p>
    </li>
  );
}

const ROW =
  'flex flex-wrap items-center gap-4 rounded-md border-[length:var(--border-width)] border-border p-4';

/** Figma "08 · Aplicações / Web · Área dos pais". */
export function GuardianDashboard({
  store,
  familyId,
  profile,
  childrenProfiles,
  members,
}: {
  store: InMemoryStore;
  familyId: string;
  profile: ActiveProfile;
  childrenProfiles: readonly ChildProfile[];
  members: readonly FamilyMember[];
}) {
  const { preferences } = useAccessibility();
  const [childFilter, setChildFilter] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [historySize, setHistorySize] = useState(HISTORY_PAGE);
  const [note, setNote] = useState<NoteRequest | null>(null);
  const queueTitleRef = useRef<HTMLHeadingElement>(null);
  const actorUid = profile.uid;

  const load = useCallback(() => {
    const now = new Date();
    const start = weekStartDate(weekOffset);
    return getGuardianBoard(store, {
      familyId,
      actorUid,
      weekStart: toLocalDate(start),
      weekEnd: toLocalDate(addDays(start, 6)),
      today: toLocalDate(now),
      nowIso: now.toISOString(),
    });
  }, [store, familyId, actorUid, weekOffset]);
  const { data, feedback, act } = useGuardianAction(load);

  if (!data) {
    return <p className="text-ink-muted">Carregando o painel…</p>;
  }

  const names = familyNames(members, childrenProfiles);
  const today = toLocalDate(new Date());
  const weekStart = weekStartDate(weekOffset);
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  const visible = (item: { childId: string }) => !childFilter || item.childId === childFilter;
  const weekTasks = data.weekTasks.filter(visible);
  const events = data.events.filter(visible);
  const queue = data.queue.filter(visible);
  const helpRequests = data.helpRequests.filter(visible);
  const history = data.history.filter(visible);

  const doneCount = weekTasks.filter((task) => task.status === 'COMPLETED').length;
  const awaitingCount = weekTasks.filter((task) => task.status === 'AWAITING_CONFIRMATION').length;
  const openCount = weekTasks.filter(isOpen).length;

  const base = (nowIso: string, task: TaskInstance) => ({
    familyId,
    actorUid,
    instanceId: task.id,
    nowIso,
  });

  const approve = (items: readonly TaskInstance[]) => {
    void act(async (nowIso) => {
      const approved: TaskInstance[] = [];
      let handled: TaskInstance | null = null;
      let skipped = 0;
      // One by one: an item another guardian already handled must not stop the others.
      for (const item of items) {
        try {
          const result = await confirmTask(store, base(nowIso, item));
          if (result.confirmedNow) approved.push(result.task);
          else handled = result.task;
        } catch {
          skipped += 1;
        }
      }
      const [first] = approved;
      if (!first) {
        return handled
          ? {
              tone: 'info',
              message: `Já aprovada por ${names.person(handled.confirmedBy)}. Nenhum ponto foi duplicado.`,
            }
          : { tone: 'info', message: 'A fila mudou. Confira o que ainda falta.' };
      }
      if (approved.length === 1 && items.length === 1) {
        return {
          tone: 'success',
          message: `Aprovado! ${names.child(first.childId)} ganhou ${first.points} pontos.`,
        };
      }
      const rest = items.length - approved.length;
      return {
        tone: 'success',
        message: `${approved.length} tarefas aprovadas.${rest || skipped ? ` ${rest} já tinham mudado.` : ''}`,
      };
      // The approved rows leave the queue; keep keyboard users at the queue.
    }).then(() => queueTitleRef.current?.focus());
  };

  const askRevision = (task: TaskInstance) =>
    setNote({
      title: 'Pedir ajuste',
      description: `${names.child(task.childId)} vê o recado em “${task.title}” e tenta de novo. Nenhum ponto é perdido.`,
      label: 'O que ajustar?',
      confirmLabel: 'Enviar pedido de ajuste',
      required: true,
      onConfirm: (text) =>
        void act(async (nowIso) => {
          await requestTaskRevision(store, { ...base(nowIso, task), note: text });
          return {
            tone: 'info',
            message: `Pedido de ajuste enviado para ${names.child(task.childId)}.`,
          };
        }),
    });

  const askReversal = (task: TaskInstance) =>
    setNote({
      title: 'Estornar aprovação',
      description: `${pluralize(task.points, 'ponto sai', 'pontos saem')} do saldo de ${names.child(task.childId)} por “${task.title}”. O estorno fica no extrato.`,
      label: 'Motivo do estorno',
      confirmLabel: 'Estornar',
      required: true,
      onConfirm: (reason) =>
        void act(async (nowIso) => {
          const result = await revertCompletedTask(store, { ...base(nowIso, task), reason });
          const held = result.heldRedemptions.length;
          return {
            tone: 'info',
            message: `Aprovação estornada.${held ? ` ${pluralize(held, 'troca ficou', 'trocas ficaram')} em espera de saldo.` : ''}`,
          };
        }),
    });

  const queueCard = (
    <Card
      title="Fila de confirmação"
      titleRef={queueTitleRef}
      action={
        queue.length > 1 ? (
          <Button variant="primary" icon="done" onClick={() => approve(queue)}>
            Aprovar todas ({queue.length})
          </Button>
        ) : null
      }
    >
      {queue.length === 0 ? (
        <p className="flex items-center gap-2 text-ink-muted">
          <Icon name="done" className="h-[1.25em] w-[1.25em] text-accent-ink" />
          Tudo em dia! Nada esperando confirmação.
        </p>
      ) : (
        <ul className="space-y-3">
          {queue.map((task) => (
            <li key={task.id} className={ROW}>
              <TaskIconBox task={task} />
              <div className="min-w-0 flex-1 basis-48">
                <p className="font-semibold leading-5 text-ink">{task.title}</p>
                <p className="text-sm text-ink-muted">
                  {names.child(task.childId)} · {when(task.completedAt)} ·{' '}
                  {pluralize(task.points, 'ponto', 'pontos')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" icon="done" onClick={() => approve([task])}>
                  Aprovar<span className="sr-only"> {task.title}</span>
                </Button>
                <Button icon="pencil" onClick={() => askRevision(task)}>
                  Pedir ajuste<span className="sr-only"> em {task.title}</span>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {helpRequests.map((task) => {
        const request = task.helpRequests.at(-1);
        return (
          <p key={task.id} className="flex gap-2 rounded-[12px] bg-help-soft p-3 text-ink">
            <Icon name="help" className="mt-0.5 h-[1.5em] w-[1.5em] text-help-ink" />
            <span>
              {names.child(task.childId)} pediu ajuda em “{task.title}”
              {request
                ? ` às ${formatTime(request.requestedAt)} (${request.message ?? HELP_TAG_LABELS[request.tag]})`
                : ''}
              . Ninguém perde pontos por pedir ajuda.
            </span>
          </p>
        );
      })}
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-0.5">
          <h1 className="font-display text-[2rem] font-extrabold leading-10 text-ink">
            Painel da família
          </h1>
          <p className="text-ink-muted">
            {formatLongDate(new Date())} · você acompanha{' '}
            {listNames(childrenProfiles.map((child) => names.child(child.id)))}
          </p>
        </div>
        <ChildFilter
          value={childFilter}
          onChange={setChildFilter}
          options={[
            { id: null, label: 'Todos' },
            ...childrenProfiles.map((child) => ({ id: child.id, label: names.child(child.id) })),
          ]}
        />
      </div>

      <FeedbackMessage feedback={feedback} />

      {preferences.simpleMode ? (
        queueCard
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => setWeekOffset((value) => value - 1)}>Semana anterior</Button>
            <h2 className="font-display text-xl font-bold text-ink" aria-live="polite">
              Semana de {dayFormat.format(weekDays[0])} a {dayFormat.format(weekDays[6])}
            </h2>
            <Button onClick={() => setWeekOffset((value) => value + 1)}>Próxima semana</Button>
            {weekOffset !== 0 ? (
              <Button variant="primary" onClick={() => setWeekOffset(0)}>
                Voltar para esta semana
              </Button>
            ) : null}
          </div>

          <ul className="grid gap-4 sm:grid-cols-3" aria-label="Resumo da semana">
            <StatCard status="COMPLETED" value={doneCount} caption="realizadas na semana" />
            <StatCard status="PENDING" value={openCount} caption="pendentes na semana" />
            <StatCard
              status="AWAITING_CONFIRMATION"
              value={awaitingCount}
              caption="da semana esperando você"
            />
          </ul>

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
            <div className="space-y-4">
              {queueCard}

              <Card title="Atividades da semana">
                {weekDays.map((day) => {
                  const date = toLocalDate(day);
                  const tasks = weekTasks.filter((task) => task.scheduledDate === date);
                  return (
                    <details key={`${weekOffset}-${date}`} open={date === today} className="group">
                      <summary className="flex min-h-[var(--touch-target)] cursor-pointer flex-wrap items-center gap-2 font-semibold text-ink">
                        <Icon
                          name="chevron"
                          className="h-[1.25em] w-[1.25em] group-open:rotate-90"
                        />
                        {fullDateFormat.format(day)}
                        {date === today ? ' (hoje)' : ''}
                        <span className="font-normal text-ink-muted">
                          · {tasks.filter((task) => task.status === 'COMPLETED').length} de{' '}
                          {pluralize(tasks.length, 'feita', 'feitas')}
                        </span>
                      </summary>
                      {tasks.length === 0 ? (
                        <p className="py-2 text-ink-muted">Sem atividades neste dia.</p>
                      ) : (
                        <ul className="space-y-3 py-2">
                          {tasks.map((task) => (
                            <li key={task.id} className="flex flex-wrap items-center gap-4">
                              <TaskIconBox task={task} />
                              <div className="min-w-0 flex-1 basis-40">
                                <p className="font-semibold leading-5 text-ink">{task.title}</p>
                                <p className="text-sm text-ink-muted">
                                  {names.child(task.childId)} · {PERIODS[task.period].label} ·{' '}
                                  {pluralize(task.points, 'ponto', 'pontos')}
                                </p>
                              </div>
                              <StatusBadge status={task.status} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </details>
                  );
                })}
              </Card>
            </div>

            <div className="space-y-4">
              <Card title="Agenda escolar · FIAP School">
                {events.length === 0 ? (
                  <p className="text-ink-muted">Nada na agenda nesta semana.</p>
                ) : (
                  <ul className="space-y-3">
                    {events.map((event) => {
                      const date = parseLocalDate(event.date);
                      return (
                        <li key={event.id} className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-[14px] bg-primary-soft text-sm font-semibold uppercase leading-4 text-primary-ink"
                          >
                            {weekdayFormat.format(date).replace('.', '')}
                            <span className="text-base">{date.getDate()}</span>
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold leading-5 text-ink">{event.title}</p>
                            <p className="text-sm text-ink-muted">
                              <span className="sr-only">{fullDateFormat.format(date)} · </span>
                              {eventDetails(event)} · {names.child(event.childId)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              <Card title="Histórico">
                {history.length === 0 ? (
                  <p className="text-ink-muted">Nada concluído ainda.</p>
                ) : (
                  <ul className="space-y-3">
                    {history.slice(0, historySize).map((task) => (
                      <li key={task.id} className="space-y-1">
                        <p className="font-semibold leading-5 text-ink">
                          {task.confirmedBy === 'AUTO'
                            ? `Confirmação automática: “${task.title}”`
                            : `${names.person(task.confirmedBy)} aprovou “${task.title}”`}
                        </p>
                        <p className="text-sm text-ink-muted">
                          {names.child(task.childId)} · {when(task.confirmedAt ?? task.completedAt)}
                        </p>
                        {task.status === 'REVISED' ? (
                          <p className="text-sm font-semibold text-warning-text">
                            Estornado por {names.person(task.revisedBy)} · {when(task.revisedAt)}:{' '}
                            {task.revisionNote}
                          </p>
                        ) : (
                          <Button icon="undo" onClick={() => askReversal(task)}>
                            Estornar<span className="sr-only"> {task.title}</span>
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {history.length > historySize ? (
                  <Button onClick={() => setHistorySize((size) => size + HISTORY_PAGE)}>
                    Ver mais
                  </Button>
                ) : null}
              </Card>
            </div>
          </div>
        </>
      )}

      <NoteDialog request={note} onClose={() => setNote(null)} />
    </div>
  );
}
