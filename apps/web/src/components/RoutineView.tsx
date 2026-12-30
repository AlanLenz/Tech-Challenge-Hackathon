'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  listTaskTemplates,
  retireTaskTemplates,
  saveTaskActivity,
} from '@parenting-tools/application';
import type { ChildProfile, InMemoryStore, TaskTemplate } from '@parenting-tools/domain';
import { toLocalDate } from '@/demo/demo-family';
import {
  describeRecurrence,
  draftFromTemplates,
  groupTemplates,
  newTaskDraft,
  SKILL_LABELS,
  templatesFromDraft,
  type TaskDraft,
} from './routine-model';
import { TaskForm } from './TaskForm';
import { PERIODS, pluralize, taskIcon } from './task-presentation';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { ConfirmDelete } from './ui/ConfirmDelete';
import { Modal } from './ui/Dialog';
import { FeedbackMessage, type Feedback } from './ui/FeedbackMessage';
import { Icon } from './ui/Icon';

interface Editing {
  draft: TaskDraft;
  replaceTemplateIds: string[];
}

const joinTitles = (group: readonly TaskTemplate[]) =>
  group.map((template) => template.title).join(' · ');

function TaskRow({
  group,
  onEdit,
  onDelete,
}: {
  group: TaskTemplate[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  const first = group[0]!;
  const isBlock = first.choiceMode === 'PICK_ONE_OF_THREE';
  const title = joinTitles(group);
  const details = [
    describeRecurrence(first),
    `${PERIODS[first.period].label}${first.scheduledTime ? ` ${first.scheduledTime}` : ''}`,
    pluralize(first.points, 'ponto', 'pontos'),
    first.confirmationLevel === 'AUTO' ? 'Confirmação automática' : 'Você confirma',
    ...(isBlock ? [] : [SKILL_LABELS[first.skillCategory]]),
    ...(first.steps.length && !isBlock ? [pluralize(first.steps.length, 'etapa', 'etapas')] : []),
    ...(first.choiceMode === 'FREE_ORDER' ? ['Ordem livre'] : []),
  ];

  return (
    <li className="flex flex-wrap items-center gap-4 rounded-md border-[length:var(--border-width)] border-border p-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-accent-soft text-accent-ink">
        <Icon name={taskIcon(first)} />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        {isBlock ? <p className="text-sm font-semibold text-primary-ink">Escolhe 1 de 3</p> : null}
        <p className="font-semibold leading-5 text-ink">{title}</p>
        <p className="text-sm text-ink-muted">{details.join(' · ')}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button icon="pencil" onClick={onEdit}>
          Editar<span className="sr-only"> {title}</span>
        </Button>
        <Button icon="trash" onClick={onDelete}>
          Excluir<span className="sr-only"> {title}</span>
        </Button>
      </div>
    </li>
  );
}

export function RoutineView({
  store,
  familyId,
  actorUid,
  childrenProfiles,
}: {
  store: InMemoryStore;
  familyId: string;
  actorUid: string;
  childrenProfiles: readonly ChildProfile[];
}) {
  const [templates, setTemplates] = useState<TaskTemplate[] | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<TaskTemplate[] | null>(null);
  const today = toLocalDate(new Date());

  const load = useCallback(
    () => listTaskTemplates(store, { familyId, actorUid }),
    [store, familyId, actorUid],
  );

  useEffect(() => {
    let cancelled = false;
    void load().then((next) => {
      if (!cancelled) setTemplates(next);
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const save = async (draft: TaskDraft): Promise<string | null> => {
    if (!editing) return null;
    try {
      const nowIso = new Date().toISOString();
      await saveTaskActivity(store, {
        familyId,
        actorUid,
        templates: templatesFromDraft(draft, familyId, actorUid, nowIso),
        replaceTemplateIds: editing.replaceTemplateIds,
        todayStr: today,
        nowIso,
      });
    } catch {
      return 'Não deu para salvar agora. Tente de novo.';
    }
    setTemplates(await load());
    setEditing(null);
    setFeedback({ tone: 'success', message: 'Tarefa salva!' });
    return null;
  };

  const remove = async (group: readonly TaskTemplate[]) => {
    setDeleting(null);
    try {
      await retireTaskTemplates(store, {
        familyId,
        actorUid,
        templateIds: group.map((template) => template.id),
        todayStr: today,
        nowIso: new Date().toISOString(),
      });
      setTemplates(await load());
      setFeedback({ tone: 'success', message: 'Tarefa excluída. O histórico continua salvo.' });
    } catch {
      setFeedback({ tone: 'error', message: 'Não deu para excluir agora. Tente de novo.' });
    }
  };

  const openCreate = () => {
    setFeedback(null);
    setEditing({
      draft: newTaskDraft(childrenProfiles[0]?.id ?? '', today),
      replaceTemplateIds: [],
    });
  };

  const openEdit = (group: readonly TaskTemplate[]) => {
    setFeedback(null);
    setEditing({
      draft: draftFromTemplates(group),
      replaceTemplateIds: group.map((template) => template.id),
    });
  };

  if (!templates) {
    return <p className="text-ink-muted">Carregando a rotina…</p>;
  }

  const isNew = editing?.replaceTemplateIds.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-0.5">
          <h1 className="font-display text-[2rem] font-extrabold leading-10 text-ink">
            Tarefas e rotina
          </h1>
          <p className="text-ink-muted">O que se repete na semana de cada filho.</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={openCreate}
          disabled={childrenProfiles.length === 0}
        >
          Nova tarefa
        </Button>
      </div>

      <FeedbackMessage feedback={feedback} />

      {childrenProfiles.length === 0 ? (
        <p className="text-ink-muted">Cadastre um filho em “Família e filhos” para começar.</p>
      ) : (
        childrenProfiles.map((child) => {
          const groups = groupTemplates(templates.filter((item) => item.childId === child.id));
          return (
            <Card key={child.id} title={child.name}>
              {groups.length === 0 ? (
                <p className="text-ink-muted">Nenhuma tarefa cadastrada ainda.</p>
              ) : (
                <ul className="space-y-3">
                  {groups.map((group) => (
                    <TaskRow
                      key={group[0]!.id}
                      group={group}
                      onEdit={() => openEdit(group)}
                      onDelete={() => setDeleting(group)}
                    />
                  ))}
                </ul>
              )}
            </Card>
          );
        })
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={isNew ? 'Nova tarefa' : 'Editar tarefa'}
      >
        {editing ? (
          <TaskForm
            initial={editing.draft}
            isNew={isNew}
            today={today}
            childrenProfiles={childrenProfiles}
            onCancel={() => setEditing(null)}
            onSubmit={save}
          />
        ) : null}
      </Modal>

      <ConfirmDelete
        open={deleting !== null}
        title="Excluir tarefa?"
        description={`“${deleting ? joinTitles(deleting) : ''}” deixa de aparecer. O que já foi feito continua no histórico.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void remove(deleting!)}
      />
    </div>
  );
}
