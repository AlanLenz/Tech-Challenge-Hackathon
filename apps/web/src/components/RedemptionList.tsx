'use client';

import { useState } from 'react';
import { resolveRedemption } from '@parenting-tools/application';
import type { InMemoryStore, Redemption } from '@parenting-tools/domain';
import type { FamilyNames } from './family-names';
import { formatTime, pluralize } from './task-presentation';
import { Button } from './ui/Button';
import type { Feedback } from './ui/FeedbackMessage';
import { Icon } from './ui/Icon';
import { NoteDialog, type NoteRequest } from './ui/NoteDialog';

/** Pending redemptions with the guardian's decision. Shared by the alerts and the store. */
export function RedemptionList({
  store,
  familyId,
  actorUid,
  redemptions,
  names,
  act,
}: {
  store: InMemoryStore;
  familyId: string;
  actorUid: string;
  redemptions: readonly Redemption[];
  names: FamilyNames;
  act: (action: (nowIso: string) => Promise<Feedback>) => Promise<void>;
}) {
  const [note, setNote] = useState<NoteRequest | null>(null);

  const resolve = (item: Redemption, decision: 'APPROVE' | 'CANCEL', text?: string) =>
    void act(async (nowIso) => {
      try {
        const { redemption } = await resolveRedemption(store, {
          familyId,
          actorUid,
          redemptionId: item.id,
          decision,
          ...(text ? { note: text } : {}),
          nowIso,
        });
        if (redemption.resolvedAt !== nowIso) {
          return {
            tone: 'info',
            message: `Essa troca já tinha sido resolvida por ${names.person(redemption.resolvedBy)}.`,
          };
        }
      } catch (error) {
        if (error instanceof Error && error.name === 'InsufficientBalanceError') {
          return {
            tone: 'error',
            message: `${names.child(item.childId)} ainda não tem pontos suficientes para esta troca.`,
          };
        }
        throw error;
      }
      return decision === 'APPROVE'
        ? { tone: 'success', message: `Troca aprovada: ${item.rewardTitle}.` }
        : { tone: 'info', message: 'Troca recusada. Os pontos voltaram para o saldo.' };
    });

  if (redemptions.length === 0) {
    return <p className="text-ink-muted">Nenhuma troca esperando você.</p>;
  }

  return (
    <>
      <ul className="space-y-3">
        {redemptions.map((item) => {
          const onHold = item.status === 'ON_HOLD_BALANCE';
          return (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-4 rounded-md border-[length:var(--border-width)] border-border p-4"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-achievement-bg text-achievement-text">
                <Icon name="gift" />
              </span>
              <div className="min-w-0 flex-1 basis-48">
                <p className="font-semibold leading-5 text-ink">{item.rewardTitle}</p>
                <p className="text-sm text-ink-muted">
                  {names.child(item.childId)} · {pluralize(item.costPoints, 'ponto', 'pontos')} ·
                  pedido às {formatTime(item.requestedAt)}
                </p>
                {onHold ? (
                  <p className="flex items-center gap-2 text-sm font-semibold text-warning-text">
                    <Icon name="alert" className="h-[1.25em] w-[1.25em]" />
                    Em espera de saldo: um estorno reduziu os pontos.
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" icon="done" onClick={() => resolve(item, 'APPROVE')}>
                  Aprovar troca<span className="sr-only"> {item.rewardTitle}</span>
                </Button>
                <Button
                  icon="close"
                  onClick={() =>
                    setNote({
                      title: 'Recusar troca',
                      description: `“${item.rewardTitle}”, pedida por ${names.child(item.childId)}. Os pontos voltam para o saldo.`,
                      label: 'Recado (opcional)',
                      confirmLabel: 'Recusar troca',
                      required: false,
                      onConfirm: (text) => resolve(item, 'CANCEL', text),
                    })
                  }
                >
                  Recusar<span className="sr-only"> {item.rewardTitle}</span>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <NoteDialog request={note} onClose={() => setNote(null)} />
    </>
  );
}
