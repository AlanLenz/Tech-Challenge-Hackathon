'use client';

import { useCallback, useState, type FormEvent } from 'react';
import {
  getChildProgressSummary,
  listOpenRedemptions,
  listRewards,
  upsertReward,
} from '@parenting-tools/application';
import type { ChildProfile, FamilyMember, InMemoryStore, Reward } from '@parenting-tools/domain';
import { ChildProgress } from './ChildProgress';
import { familyNames } from './family-names';
import { RedemptionList } from './RedemptionList';
import { newId } from './routine-model';
import { pluralize } from './task-presentation';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { ChoiceGroup } from './ui/ChoiceControls';
import { ConfirmDelete } from './ui/ConfirmDelete';
import { Modal } from './ui/Dialog';
import { FeedbackMessage } from './ui/FeedbackMessage';
import { Icon, isIconName } from './ui/Icon';
import { SelectField } from './ui/SelectField';
import { TextField } from './ui/TextField';
import { useGuardianAction } from './useGuardianAction';

const REWARD_ICONS = [
  { value: 'gift', label: 'Presente' },
  { value: 'star', label: 'Estrela' },
  { value: 'utensils', label: 'Refeição' },
  { value: 'paw', label: 'Passeio com pet' },
  { value: 'blocks', label: 'Brincadeira' },
  { value: 'book', label: 'Livro' },
];

interface RewardDraft {
  original?: Reward;
  title: string;
  description: string;
  icon: string;
  costPoints: string;
}

function RewardForm({
  initial,
  onCancel,
  onSubmit,
}: {
  initial: RewardDraft;
  onCancel: () => void;
  onSubmit: (draft: RewardDraft) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const update = (patch: Partial<RewardDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const cost = Number(draft.costPoints);
    if (!draft.title.trim()) return setError('Informe o título.');
    if (!Number.isInteger(cost) || cost < 1 || cost > 100000) {
      return setError('O custo precisa ser um número inteiro de 1 a 100000.');
    }
    onSubmit(draft);
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <TextField
        label="Título"
        value={draft.title}
        maxLength={200}
        onChange={(event) => update({ title: event.target.value })}
        required
      />
      <TextField
        label="Descrição (opcional)"
        value={draft.description}
        maxLength={1000}
        onChange={(event) => update({ description: event.target.value })}
      />
      <SelectField
        label="Ícone"
        value={draft.icon}
        options={REWARD_ICONS}
        onChange={(event) => update({ icon: event.target.value })}
      />
      <TextField
        label="Custo em pontos"
        type="number"
        min={1}
        value={draft.costPoints}
        onChange={(event) => update({ costPoints: event.target.value })}
        required
      />
      {error ? <FeedbackMessage feedback={{ tone: 'error', message: error }} /> : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Button onClick={onCancel}>Cancelar</Button>
        <Button type="submit" variant="primary" icon="check">
          Salvar recompensa
        </Button>
      </div>
    </form>
  );
}

export function RewardsView({
  store,
  familyId,
  actorUid,
  childrenProfiles,
  members,
}: {
  store: InMemoryStore;
  familyId: string;
  actorUid: string;
  childrenProfiles: readonly ChildProfile[];
  members: readonly FamilyMember[];
}) {
  const [selectedChild, setSelectedChild] = useState<string | null>(null);
  const [editing, setEditing] = useState<RewardDraft | null>(null);
  const [deleting, setDeleting] = useState<Reward | null>(null);
  const childId = selectedChild ?? childrenProfiles[0]?.id ?? null;

  const load = useCallback(async () => {
    const [rewards, redemptions, progress] = await Promise.all([
      listRewards(store, { familyId, actorUid }),
      listOpenRedemptions(store, { familyId, actorUid }),
      childId ? getChildProgressSummary(store, { familyId, actorUid, childId }) : null,
    ]);
    return { rewards, redemptions, childId, progress };
  }, [store, familyId, actorUid, childId]);
  const { data, feedback, setFeedback, act } = useGuardianAction(load);

  if (!data) {
    return <p className="text-ink-muted">Carregando a loja…</p>;
  }

  const names = familyNames(members, childrenProfiles);

  const save = (reward: Reward, message: string) =>
    void act(async () => {
      await upsertReward(store, actorUid, reward);
      return { tone: 'success', message };
    });

  const submit = (draft: RewardDraft) => {
    const nowIso = new Date().toISOString();
    setEditing(null);
    save(
      {
        id: draft.original?.id ?? newId('reward'),
        familyId,
        title: draft.title.trim(),
        ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
        icon: draft.icon,
        costPoints: Number(draft.costPoints),
        active: true,
        createdBy: draft.original?.createdBy ?? actorUid,
        createdAt: draft.original?.createdAt ?? nowIso,
        updatedAt: nowIso,
      },
      'Recompensa salva!',
    );
  };

  const open = (original?: Reward) => {
    setFeedback(null);
    setEditing({
      original,
      title: original?.title ?? '',
      description: original?.description ?? '',
      icon: original?.icon ?? 'gift',
      costPoints: String(original?.costPoints ?? 50),
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-0.5">
        <h1 className="font-display text-[2rem] font-extrabold leading-10 text-ink">
          Loja e evolução
        </h1>
        <p className="text-ink-muted">Experiências em família, extrato e habilidades.</p>
      </div>

      <FeedbackMessage feedback={feedback} />

      <Card title="Trocas pendentes">
        <RedemptionList
          store={store}
          familyId={familyId}
          actorUid={actorUid}
          redemptions={data.redemptions}
          names={names}
          act={act}
        />
      </Card>

      <Card
        title="Recompensas"
        action={
          <Button variant="primary" icon="plus" onClick={() => open()}>
            Nova recompensa
          </Button>
        }
      >
        {data.rewards.length === 0 ? (
          <p className="text-ink-muted">Nenhuma recompensa cadastrada.</p>
        ) : (
          <ul className="space-y-3">
            {data.rewards.map((reward) => (
              <li
                key={reward.id}
                className="flex flex-wrap items-center gap-4 rounded-md border-[length:var(--border-width)] border-border p-4"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-achievement-bg text-achievement-text">
                  <Icon name={isIconName(reward.icon) ? reward.icon : 'gift'} />
                </span>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-semibold leading-5 text-ink">{reward.title}</p>
                  <p className="text-sm text-ink-muted">
                    {pluralize(reward.costPoints, 'ponto', 'pontos')}
                    {reward.description ? ` · ${reward.description}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button icon="pencil" onClick={() => open(reward)}>
                    Editar<span className="sr-only"> {reward.title}</span>
                  </Button>
                  <Button icon="trash" onClick={() => setDeleting(reward)}>
                    Excluir<span className="sr-only"> {reward.title}</span>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {childId ? (
        <ChoiceGroup
          legend="Evolução de"
          value={childId}
          options={childrenProfiles.map((child) => ({
            value: child.id,
            label: names.child(child.id),
          }))}
          onChange={setSelectedChild}
        />
      ) : null}
      {data.progress && data.childId === childId && childId ? (
        <ChildProgress name={names.child(childId)} names={names} {...data.progress} />
      ) : null}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.original ? 'Editar recompensa' : 'Nova recompensa'}
      >
        {editing ? (
          <RewardForm initial={editing} onCancel={() => setEditing(null)} onSubmit={submit} />
        ) : null}
      </Modal>

      <ConfirmDelete
        open={deleting !== null}
        title="Excluir recompensa?"
        description={`“${deleting?.title ?? ''}” sai da loja. Trocas já pedidas continuam valendo.`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const reward = deleting!;
          setDeleting(null);
          save(
            { ...reward, active: false, updatedAt: new Date().toISOString() },
            'Recompensa excluída.',
          );
        }}
      />
    </div>
  );
}
