'use client';

import { useState, type FormEvent } from 'react';
import type { ChildProfile, SkillCategory } from '@parenting-tools/domain';
import {
  newId,
  SKILL_LABELS,
  TASK_ICON_OPTIONS,
  validateDraft,
  WEEKDAYS,
  withChoiceMode,
  type OptionDraft,
  type TaskDraft,
} from './routine-model';
import { PERIODS } from './task-presentation';
import { Button } from './ui/Button';
import { CheckboxGroup, ChoiceGroup } from './ui/ChoiceControls';
import { FeedbackMessage } from './ui/FeedbackMessage';
import { SelectField } from './ui/SelectField';
import { TextField } from './ui/TextField';

const SKILL_OPTIONS = Object.entries(SKILL_LABELS).map(([value, label]) => ({ value, label }));

function StepsEditor({
  steps,
  onChange,
}: {
  steps: OptionDraft['steps'];
  onChange: (steps: OptionDraft['steps']) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-base font-semibold leading-5 text-ink">
        Etapas guiadas (opcional)
      </legend>
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <TextField
              label={`Etapa ${index + 1}`}
              value={step.title}
              maxLength={200}
              onChange={(event) =>
                onChange(
                  steps.map((item) =>
                    item.id === step.id ? { ...item, title: event.target.value } : item,
                  ),
                )
              }
            />
          </div>
          <Button icon="trash" onClick={() => onChange(steps.filter((item) => item !== step))}>
            <span className="sr-only">Remover etapa {index + 1}</span>
          </Button>
        </div>
      ))}
      <Button
        icon="plus"
        disabled={steps.length >= 30}
        onClick={() => onChange([...steps, { id: newId('step'), title: '' }])}
      >
        Adicionar etapa
      </Button>
    </fieldset>
  );
}

function OptionFields({
  option,
  onChange,
}: {
  option: OptionDraft;
  onChange: (patch: Partial<OptionDraft>) => void;
}) {
  return (
    <div className="space-y-4">
      <TextField
        label="Título"
        value={option.title}
        maxLength={200}
        onChange={(event) => onChange({ title: event.target.value })}
        required
      />
      <TextField
        label="Descrição (opcional)"
        value={option.description}
        maxLength={1000}
        onChange={(event) => onChange({ description: event.target.value })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Ícone"
          value={option.icon}
          options={TASK_ICON_OPTIONS}
          onChange={(event) => onChange({ icon: event.target.value })}
        />
        <SelectField
          label="Habilidade"
          value={option.skillCategory}
          options={SKILL_OPTIONS}
          onChange={(event) => onChange({ skillCategory: event.target.value as SkillCategory })}
        />
      </div>
      <StepsEditor steps={option.steps} onChange={(steps) => onChange({ steps })} />
    </div>
  );
}

export function TaskForm({
  initial,
  isNew,
  today,
  childrenProfiles,
  onCancel,
  onSubmit,
}: {
  initial: TaskDraft;
  isNew: boolean;
  today: string;
  childrenProfiles: readonly ChildProfile[];
  onCancel: () => void;
  /** Resolves to an error message, or null when saved. */
  onSubmit: (draft: TaskDraft) => Promise<string | null>;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isBlock = draft.choiceMode === 'PICK_ONE_OF_THREE';

  const update = (patch: Partial<TaskDraft>) => setDraft((prev) => ({ ...prev, ...patch }));
  const updateOption = (index: number, patch: Partial<OptionDraft>) =>
    setDraft((prev) => ({
      ...prev,
      options: prev.options.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = validateDraft(draft, today, isNew);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setBusy(true);
    const failure = await onSubmit(draft);
    if (failure) {
      setError(failure);
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-5">
      <SelectField
        label="Para quem"
        value={draft.childId}
        options={childrenProfiles.map((child) => ({ value: child.id, label: child.name }))}
        onChange={(event) => update({ childId: event.target.value })}
      />

      <ChoiceGroup
        legend="Eu escolho"
        description="Quanto a criança decide sobre esta tarefa."
        legendStyle="label"
        value={draft.choiceMode}
        options={[
          { value: 'NONE', label: 'Tarefa fixa' },
          { value: 'FREE_ORDER', label: 'Ordem livre no turno' },
          { value: 'PICK_ONE_OF_THREE', label: 'Escolhe 1 de 3' },
        ]}
        onChange={(mode) => setDraft((prev) => withChoiceMode(prev, mode))}
      />

      {isBlock ? (
        draft.options.map((option, index) => (
          <fieldset
            key={option.templateId}
            className="space-y-4 rounded-md border-[length:var(--border-width)] border-border p-4"
          >
            <legend className="px-1 font-display text-xl font-bold text-ink">
              Opção {index + 1}
            </legend>
            <OptionFields option={option} onChange={(patch) => updateOption(index, patch)} />
          </fieldset>
        ))
      ) : (
        <OptionFields option={draft.options[0]!} onChange={(patch) => updateOption(0, patch)} />
      )}

      <ChoiceGroup
        legend="Repetição"
        legendStyle="label"
        value={draft.frequency}
        options={[
          { value: 'ONCE', label: 'Uma vez' },
          { value: 'DAILY', label: 'Todos os dias' },
          { value: 'WEEKLY', label: 'Dias da semana' },
        ]}
        onChange={(frequency) => update({ frequency })}
      />
      {draft.frequency === 'WEEKLY' ? (
        <CheckboxGroup
          legend="Quais dias"
          values={draft.daysOfWeek}
          options={WEEKDAYS}
          onChange={(daysOfWeek) => update({ daysOfWeek })}
        />
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={draft.frequency === 'ONCE' ? 'Data' : 'Começa em'}
          type="date"
          value={draft.startDate}
          onChange={(event) => update({ startDate: event.target.value })}
          required
        />
        {draft.frequency === 'ONCE' ? null : (
          <TextField
            label="Termina em (opcional)"
            type="date"
            min={draft.startDate}
            value={draft.endDate}
            onChange={(event) => update({ endDate: event.target.value })}
          />
        )}
      </div>

      <ChoiceGroup
        legend="Turno"
        legendStyle="label"
        value={draft.period}
        options={(['MORNING', 'AFTERNOON', 'NIGHT'] as const).map((value) => ({
          value,
          label: PERIODS[value].label,
        }))}
        onChange={(period) => update({ period })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Horário (opcional)"
          type="time"
          value={draft.scheduledTime}
          onChange={(event) => update({ scheduledTime: event.target.value })}
        />
        <TextField
          label="Temporizador em minutos (opcional)"
          type="number"
          min={1}
          max={480}
          value={draft.timerMinutes}
          onChange={(event) => update({ timerMinutes: event.target.value })}
        />
      </div>

      <ChoiceGroup
        legend="Confirmação"
        legendStyle="label"
        value={draft.confirmationLevel}
        options={[
          { value: 'AUTO', label: 'Automática' },
          { value: 'GUARDIAN_REQUIRED', label: 'Um responsável confirma' },
        ]}
        onChange={(confirmationLevel) => update({ confirmationLevel })}
      />
      <TextField
        label="Pontos"
        type="number"
        min={0}
        max={10000}
        value={draft.points}
        onChange={(event) => update({ points: event.target.value })}
        required
      />

      {isNew ? null : (
        <p className="text-sm text-ink-muted">
          As mudanças valem para o que ainda não foi começado, de hoje em diante. O histórico não
          muda.
        </p>
      )}
      {error ? <FeedbackMessage feedback={{ tone: 'error', message: error }} /> : null}

      <div className="flex flex-wrap justify-end gap-3">
        <Button onClick={onCancel}>Cancelar</Button>
        <Button type="submit" variant="primary" icon="check" disabled={busy}>
          Salvar tarefa
        </Button>
      </div>
    </form>
  );
}
