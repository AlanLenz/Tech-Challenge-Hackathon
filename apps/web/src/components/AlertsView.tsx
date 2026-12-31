'use client';

import { useCallback } from 'react';
import { getGuardianBoard, listOpenRedemptions } from '@parenting-tools/application';
import type { ChildProfile, FamilyMember, InMemoryStore } from '@parenting-tools/domain';
import { toLocalDate } from '@/demo/demo-family';
import { familyNames } from './family-names';
import { RedemptionList } from './RedemptionList';
import { formatTime, HELP_TAG_LABELS, pluralize } from './task-presentation';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { FeedbackMessage } from './ui/FeedbackMessage';
import { Icon } from './ui/Icon';
import { useGuardianAction } from './useGuardianAction';

/**
 * What needs a guardian now. Built from the current state of tasks and redemptions, so an item
 * leaves the list as soon as it is solved.
 */
export function AlertsView({
  store,
  familyId,
  actorUid,
  childrenProfiles,
  members,
  onOpenQueue,
}: {
  store: InMemoryStore;
  familyId: string;
  actorUid: string;
  childrenProfiles: readonly ChildProfile[];
  members: readonly FamilyMember[];
  onOpenQueue: () => void;
}) {
  const load = useCallback(async () => {
    const now = new Date();
    const today = toLocalDate(now);
    const [board, redemptions] = await Promise.all([
      getGuardianBoard(store, {
        familyId,
        actorUid,
        weekStart: today,
        weekEnd: today,
        today,
        nowIso: now.toISOString(),
      }),
      listOpenRedemptions(store, { familyId, actorUid }),
    ]);
    return { help: board.helpRequests, waiting: board.queue.length, redemptions };
  }, [store, familyId, actorUid]);
  const { data, feedback, act } = useGuardianAction(load);

  if (!data) {
    return <p className="text-ink-muted">Carregando os alertas…</p>;
  }

  const names = familyNames(members, childrenProfiles);

  return (
    <div className="space-y-6">
      <div className="space-y-0.5">
        <h1 className="font-display text-[2rem] font-extrabold leading-10 text-ink">
          Central de alertas
        </h1>
        <p className="text-ink-muted">O que precisa de você agora.</p>
      </div>

      <FeedbackMessage feedback={feedback} />

      <Card title="Preciso de ajuda">
        {data.help.length === 0 ? (
          <p className="text-ink-muted">Ninguém pediu ajuda.</p>
        ) : (
          <ul className="space-y-3">
            {data.help.map((task) => {
              const request = task.helpRequests.at(-1);
              return (
                <li
                  key={task.id}
                  className="flex flex-wrap items-center gap-4 rounded-md border-2 border-help bg-help-soft p-4"
                >
                  <Icon name="help" className="h-[2em] w-[2em] text-help-ink" />
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-semibold leading-5 text-ink">
                      {names.child(task.childId)} pediu ajuda em “{task.title}”
                    </p>
                    {request ? (
                      <p className="text-ink">
                        {HELP_TAG_LABELS[request.tag]}
                        {request.message ? `: ${request.message}` : ''} ·{' '}
                        {formatTime(request.requestedAt)}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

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
        title="Confirmações"
        action={
          data.waiting > 0 ? (
            <Button variant="primary" icon="done" onClick={onOpenQueue}>
              Abrir a fila
            </Button>
          ) : null
        }
      >
        <p className="text-ink-muted">
          {data.waiting === 0
            ? 'Nada esperando confirmação.'
            : `${pluralize(data.waiting, 'tarefa espera', 'tarefas esperam')} sua confirmação.`}
        </p>
      </Card>
    </div>
  );
}
