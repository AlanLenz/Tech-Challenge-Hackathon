'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  deleteSchoolEvent,
  listSchoolEvents,
  upsertSchoolEvent,
} from '@parenting-tools/application';
import type {
  ChildProfile,
  InMemoryStore,
  SchoolEvent,
  SchoolEventType,
} from '@parenting-tools/domain';
import { toLocalDate } from '@/demo/demo-family';
import { newId } from './routine-model';
import { EVENT_TYPES, eventDetails, parseLocalDate } from './task-presentation';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { ChoiceGroup } from './ui/ChoiceControls';
import { ConfirmDelete } from './ui/ConfirmDelete';
import { Modal } from './ui/Dialog';
import { FeedbackMessage, type Feedback } from './ui/FeedbackMessage';
import { Icon } from './ui/Icon';
import { SelectField } from './ui/SelectField';
import { TextField } from './ui/TextField';

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

interface EventDraft {
  /** Present when editing; keeps id and authorship. */
  original?: SchoolEvent;
  childId: string;
  type: SchoolEventType;
  title: string;
  subject: string;
  date: string;
  time: string;
  description: string;
}

function EventForm({
  initial,
  childrenProfiles,
  onCancel,
  onSubmit,
}: {
  initial: EventDraft;
  childrenProfiles: readonly ChildProfile[];
  onCancel: () => void;
  onSubmit: (draft: EventDraft) => Promise<string | null>;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const update = (patch: Partial<EventDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.title.trim()) return setError('Informe o título.');
    if (!draft.date) return setError('Informe a data.');
    setError(null);
    setBusy(true);
    const failure = await onSubmit(draft);
    if (failure) {
      setError(failure);
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-4">
      <SelectField
        label="Para quem"
        value={draft.childId}
        options={childrenProfiles.map((child) => ({ value: child.id, label: child.name }))}
        onChange={(event) => update({ childId: event.target.value })}
      />
      <ChoiceGroup
        legend="Tipo"
        legendStyle="label"
        value={draft.type}
        options={(['EXAM', 'ASSIGNMENT', 'EVENT'] as const).map((value) => ({
          value,
          label: EVENT_TYPES[value],
        }))}
        onChange={(type) => update({ type })}
      />
      <TextField
        label="Título"
        value={draft.title}
        maxLength={200}
        onChange={(event) => update({ title: event.target.value })}
        required
      />
      <TextField
        label="Matéria (opcional)"
        value={draft.subject}
        maxLength={100}
        onChange={(event) => update({ subject: event.target.value })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Data"
          type="date"
          value={draft.date}
          onChange={(event) => update({ date: event.target.value })}
          required
        />
        <TextField
          label="Horário (opcional)"
          type="time"
          value={draft.time}
          onChange={(event) => update({ time: event.target.value })}
        />
      </div>
      <TextField
        label="Observações (opcional)"
        value={draft.description}
        maxLength={1000}
        onChange={(event) => update({ description: event.target.value })}
      />
      {error ? <FeedbackMessage feedback={{ tone: 'error', message: error }} /> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button onClick={onCancel}>Cancelar</Button>
        <Button type="submit" variant="primary" icon="check" disabled={busy}>
          Salvar na agenda
        </Button>
      </div>
    </form>
  );
}

export function SchoolAgendaView({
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
  const [events, setEvents] = useState<SchoolEvent[] | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [editing, setEditing] = useState<EventDraft | null>(null);
  const [deleting, setDeleting] = useState<SchoolEvent | null>(null);
  const today = toLocalDate(new Date());

  const load = useCallback(
    () => listSchoolEvents(store, { familyId, actorUid }),
    [store, familyId, actorUid],
  );

  useEffect(() => {
    let cancelled = false;
    void load().then((next) => {
      if (!cancelled) setEvents(next);
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const save = async (draft: EventDraft): Promise<string | null> => {
    const nowIso = new Date().toISOString();
    try {
      await upsertSchoolEvent(store, actorUid, {
        id: draft.original?.id ?? newId('evt'),
        familyId,
        childId: draft.childId,
        title: draft.title.trim(),
        type: draft.type,
        date: draft.date,
        ...(draft.time ? { time: draft.time } : {}),
        ...(draft.subject.trim() ? { subject: draft.subject.trim() } : {}),
        ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
        createdBy: draft.original?.createdBy ?? actorUid,
        createdAt: draft.original?.createdAt ?? nowIso,
        updatedAt: nowIso,
      });
    } catch {
      return 'Não deu para salvar agora. Tente de novo.';
    }
    setEvents(await load());
    setEditing(null);
    setFeedback({ tone: 'success', message: 'Agenda atualizada!' });
    return null;
  };

  const remove = async (event: SchoolEvent) => {
    setDeleting(null);
    try {
      await deleteSchoolEvent(store, { familyId, actorUid, eventId: event.id });
      setEvents(await load());
      setFeedback({ tone: 'success', message: 'Excluído da agenda.' });
    } catch {
      setFeedback({ tone: 'error', message: 'Não deu para excluir agora. Tente de novo.' });
    }
  };

  const openCreate = () => {
    setFeedback(null);
    setEditing({
      childId: childrenProfiles[0]?.id ?? '',
      type: 'EXAM',
      title: '',
      subject: '',
      date: today,
      time: '',
      description: '',
    });
  };

  const openEdit = (event: SchoolEvent) => {
    setFeedback(null);
    setEditing({
      original: event,
      childId: event.childId,
      type: event.type,
      title: event.title,
      subject: event.subject ?? '',
      date: event.date,
      time: event.time ?? '',
      description: event.description ?? '',
    });
  };

  if (!events) {
    return <p className="text-ink-muted">Carregando a agenda…</p>;
  }

  const nameOf = (childId: string) =>
    childrenProfiles.find((child) => child.id === childId)?.name ?? childId;

  const list = (items: readonly SchoolEvent[], empty: string) =>
    items.length === 0 ? (
      <p className="text-ink-muted">{empty}</p>
    ) : (
      <ul className="space-y-3">
        {items.map((event) => (
          <li
            key={event.id}
            className="flex flex-wrap items-center gap-4 rounded-md border-[length:var(--border-width)] border-border p-4"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-primary-soft text-primary-ink">
              <Icon name="school" />
            </span>
            <div className="min-w-0 flex-1 basis-48">
              <p className="font-semibold leading-5 text-ink">{event.title}</p>
              <p className="text-sm text-ink-muted">
                {dateFormat.format(parseLocalDate(event.date))} · {eventDetails(event)} ·{' '}
                {nameOf(event.childId)}
              </p>
              {event.description ? (
                <p className="text-sm text-ink-muted">{event.description}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button icon="pencil" onClick={() => openEdit(event)}>
                Editar<span className="sr-only"> {event.title}</span>
              </Button>
              <Button icon="trash" onClick={() => setDeleting(event)}>
                Excluir<span className="sr-only"> {event.title}</span>
              </Button>
            </div>
          </li>
        ))}
      </ul>
    );

  const past = events.filter((event) => event.date < today).reverse();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-0.5">
          <h1 className="font-display text-[2rem] font-extrabold leading-10 text-ink">
            Agenda escolar
          </h1>
          <p className="text-ink-muted">Provas, entregas e eventos da escola.</p>
        </div>
        <Button
          variant="primary"
          icon="plus"
          onClick={openCreate}
          disabled={childrenProfiles.length === 0}
        >
          Novo compromisso
        </Button>
      </div>

      <FeedbackMessage feedback={feedback} />

      <Card title="Próximos">
        {list(
          events.filter((event) => event.date >= today),
          'Nada marcado daqui para frente.',
        )}
      </Card>
      {past.length > 0 ? <Card title="Anteriores">{list(past, '')}</Card> : null}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.original ? 'Editar compromisso' : 'Novo compromisso'}
      >
        {editing ? (
          <EventForm
            initial={editing}
            childrenProfiles={childrenProfiles}
            onCancel={() => setEditing(null)}
            onSubmit={save}
          />
        ) : null}
      </Modal>

      <ConfirmDelete
        open={deleting !== null}
        title="Excluir da agenda?"
        description={`“${deleting?.title ?? ''}” será apagado.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void remove(deleting!)}
      />
    </div>
  );
}
