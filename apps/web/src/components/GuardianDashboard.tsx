'use client';

import { useRef, useState } from 'react';
import { confirmTask } from '@parenting-tools/application';
import type {
  ChildProfile,
  FamilyMember,
  InMemoryStore,
  SchoolEvent,
  TaskInstance,
  TaskStatus,
} from '@parenting-tools/domain';
import { useAccessibility } from '@/accessibility/AccessibilityProvider';
import { childName, DEMO_PROFILES, type ActiveProfile } from '@/demo/demo-family';
import {
  formatLongDate,
  formatTime,
  HELP_TAG_LABELS,
  isOpen,
  PERIODS,
  pluralize,
  taskIcon,
} from './task-presentation';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { FeedbackMessage } from './ui/FeedbackMessage';
import { Icon } from './ui/Icon';
import { StatusBadge } from './ui/StatusBadge';
import { useFamilyBoard } from './useFamilyBoard';

const CHILD_FILTERS = [
  { id: null, label: 'Todos' },
  { id: 'lucas', label: 'Lucas' },
  { id: 'marina', label: 'Marina' },
] as const;

const EVENT_TYPES: Record<SchoolEvent['type'], string> = {
  EXAM: 'Prova',
  ASSIGNMENT: 'Entrega',
  EVENT: 'Evento',
};

function parseLocalDate(value: string): Date {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

const weekdayFormat = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
const fullDateFormat = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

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

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

function formatChildrenList(names: readonly string[]): string {
  if (names.length === 0) return 'sua família';
  if (names.length === 1) return names[0]!;
  return `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`;
}

/** Figma "08 · Aplicações / Web · Área dos pais". */
export function GuardianDashboard({
  store,
  profile,
  childrenProfiles,
  members,
}: {
  store: InMemoryStore;
  profile: ActiveProfile;
  childrenProfiles?: readonly ChildProfile[];
  members?: readonly FamilyMember[];
}) {
  const { preferences } = useAccessibility();
  const { data, feedback, run } = useFamilyBoard(store, profile);
  const [childFilter, setChildFilter] = useState<string | null>(null);
  const queueTitleRef = useRef<HTMLHeadingElement>(null);

  if (!data) {
    return <p className="text-ink-muted">Carregando o painel…</p>;
  }

  const childFilters =
    childrenProfiles && childrenProfiles.length > 0
      ? [
          { id: null as string | null, label: 'Todos' },
          ...childrenProfiles.map((child) => ({
            id: child.id as string | null,
            label: firstName(child.name),
          })),
        ]
      : CHILD_FILTERS;

  const resolveChildName = (id: string) => {
    const found = childrenProfiles?.find((child) => child.id === id);
    return found ? firstName(found.name) : childName(id);
  };

  const resolveActorName = (uid: string) => {
    const demo = DEMO_PROFILES.find((item) => item.uid === uid);
    if (demo) return demo.name;
    const member = members?.find((item) => item.uid === uid);
    return member?.displayName ?? 'Alguém da família';
  };

  const trackedChildrenNames =
    childrenProfiles && childrenProfiles.length > 0
      ? childrenProfiles.map((child) => firstName(child.name))
      : ['Lucas', 'Marina'];

  const visible = (item: { childId: string }) => !childFilter || item.childId === childFilter;
  const tasks = data.tasks.filter(visible);
  const events = data.events.filter(visible);
  const queue = tasks.filter((task) => task.status === 'AWAITING_CONFIRMATION');
  const helpRequests = tasks.filter((task) => task.status === 'HELP_REQUESTED');
  const doneCount = tasks.filter((task) => task.status === 'COMPLETED').length;
  const openCount = tasks.filter(isOpen).length;
  const titleById = new Map(data.tasks.map((task) => [task.id, task.title]));

  const approve = (items: readonly TaskInstance[]) => {
    void run(
      items.map((task) => task.id),
      (params) => confirmTask(store, params),
      (updated) => {
        const first = updated[0];
        return updated.length === 1 && first
          ? {
              tone: 'success',
              message: `Aprovado! ${resolveChildName(first.childId)} ganhou ${first.points} pontos.`,
            }
          : { tone: 'success', message: `${updated.length} tarefas aprovadas.` };
      },
      // The approved rows leave the queue; keep keyboard users at the queue.
    ).then(() => queueTitleRef.current?.focus());
  };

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
            <li
              key={task.id}
              className="flex flex-wrap items-center gap-4 rounded-md border-[length:var(--border-width)] border-border p-4"
            >
              <TaskIconBox task={task} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-5 text-ink">{task.title}</p>
                <p className="text-sm text-ink-muted">
                  {resolveChildName(task.childId)} · hoje {formatTime(task.completedAt)} ·{' '}
                  {pluralize(task.points, 'ponto', 'pontos')}
                </p>
              </div>
              <Button variant="primary" icon="done" onClick={() => approve([task])}>
                Aprovar<span className="sr-only"> {task.title}</span>
              </Button>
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
              {resolveChildName(task.childId)} pediu ajuda em “{task.title}”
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
            {formatLongDate(new Date())} · você acompanha {formatChildrenList(trackedChildrenNames)}
          </p>
        </div>
        <div role="group" aria-label="Filtrar por criança" className="flex flex-wrap gap-2">
          {childFilters.map((filter) => {
            const pressed = childFilter === filter.id;
            return (
              <Button
                key={`${filter.id ?? 'all'}-${filter.label}`}
                variant={pressed ? 'primary' : 'secondary'}
                icon={pressed ? 'check' : undefined}
                aria-pressed={pressed}
                onClick={() => setChildFilter(filter.id)}
              >
                {filter.label}
              </Button>
            );
          })}
        </div>
      </div>

      <FeedbackMessage feedback={feedback} />

      {preferences.simpleMode ? (
        queueCard
      ) : (
        <>
          <section aria-labelledby="resumo-heading">
            <h2 id="resumo-heading" className="sr-only">
              Resumo de hoje
            </h2>
            <ul className="grid gap-4 sm:grid-cols-3">
              <StatCard
                status="COMPLETED"
                value={doneCount}
                caption={`de ${pluralize(tasks.length, 'atividade', 'atividades')} de hoje`}
              />
              <StatCard status="PENDING" value={openCount} caption="ainda na linha do tempo" />
              <StatCard
                status="AWAITING_CONFIRMATION"
                value={queue.length}
                caption="esperando você"
              />
            </ul>
          </section>

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
            <div className="space-y-4">
              {queueCard}
              <Card title="Todas as atividades de hoje">
                {tasks.length === 0 ? (
                  <p className="text-ink-muted">Nenhuma atividade cadastrada para hoje.</p>
                ) : (
                  <ul className="space-y-3">
                    {tasks.map((task) => (
                      <li key={task.id} className="flex flex-wrap items-center gap-4">
                        <TaskIconBox task={task} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold leading-5 text-ink">{task.title}</p>
                          <p className="text-sm text-ink-muted">
                            {resolveChildName(task.childId)} · {PERIODS[task.period].label} ·{' '}
                            {pluralize(task.points, 'ponto', 'pontos')}
                          </p>
                        </div>
                        <StatusBadge status={task.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            <Card title="Agenda escolar · FIAP School">
              {events.length === 0 ? (
                <p className="text-ink-muted">Nada na agenda nos próximos 7 dias.</p>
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
                            {EVENT_TYPES[event.type]} · {resolveChildName(event.childId)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <h3 className="flex items-center gap-2 pt-2 font-semibold text-ink-muted">
                <Icon name="history" className="h-[1.25em] w-[1.25em]" />
                Histórico
              </h3>
              {data.history.length === 0 ? (
                <p className="text-sm text-ink-muted">Nenhuma aprovação ainda hoje.</p>
              ) : (
                <ul className="space-y-1 text-sm text-ink-muted">
                  {data.history.slice(0, 5).map((entry) => (
                    <li key={entry.id}>
                      {resolveActorName(entry.actorUid)} aprovou “
                      {titleById.get(entry.targetId) ?? 'uma tarefa'}” ·{' '}
                      {formatTime(entry.createdAt)}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
