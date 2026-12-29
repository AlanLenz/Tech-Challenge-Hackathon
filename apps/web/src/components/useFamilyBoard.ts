'use client';

import { useCallback, useEffect, useState } from 'react';
import { getWeeklyOrDailyTimeline } from '@parenting-tools/application';
import type {
  AuditLogEntry,
  InMemoryStore,
  SchoolEvent,
  TaskInstance,
} from '@parenting-tools/domain';
import { useFeedbackSound } from '@/accessibility/useFeedbackSound';
import { addDays, DEMO_FAMILY_ID, toLocalDate, type ActiveProfile } from '@/demo/demo-family';
import type { Feedback } from './ui/FeedbackMessage';

export interface ActionParams {
  familyId: string;
  actorUid: string;
  instanceId: string;
  nowIso: string;
}

interface BoardData {
  tasks: TaskInstance[];
  events: SchoolEvent[];
  history: AuditLogEntry[];
}

/**
 * Today's tasks and the next 7 days of school events, read through the application use cases
 * on the in-memory repositories, plus a runner for task actions that reports the outcome.
 */
export function useFamilyBoard(store: InMemoryStore, profile: ActiveProfile) {
  const playSound = useFeedbackSound();
  const [data, setData] = useState<BoardData | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const familyId = profile.familyId ?? DEMO_FAMILY_ID;

  const load = useCallback(async (): Promise<BoardData> => {
    const now = new Date();
    const today = toLocalDate(now);
    const [timeline, audit] = await Promise.all([
      getWeeklyOrDailyTimeline(store, {
        familyId,
        actorUid: profile.uid,
        startDate: today,
        endDate: toLocalDate(addDays(now, 6)),
        ...(profile.childId ? { childId: profile.childId } : {}),
      }),
      store.auditLogs.listByFamily(familyId),
    ]);
    return {
      tasks: timeline.tasks.filter((task) => task.scheduledDate === today),
      events: timeline.schoolEvents,
      history: audit.filter((entry) => entry.action === 'TASK_CONFIRMED').reverse(),
    };
  }, [store, familyId, profile.uid, profile.childId]);

  useEffect(() => {
    let cancelled = false;
    void load().then((next) => {
      if (!cancelled) setData(next);
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  /** Runs a use case, reloads and returns the fresh tasks, or null if it failed. */
  const run = useCallback(
    async (
      instanceIds: readonly string[],
      action: (params: ActionParams) => Promise<unknown>,
      describe: (updated: TaskInstance[]) => Feedback,
    ): Promise<TaskInstance[] | null> => {
      try {
        const nowIso = new Date().toISOString();
        for (const instanceId of instanceIds) {
          await action({ familyId, actorUid: profile.uid, instanceId, nowIso });
        }
        const next = await load();
        setData(next);
        const updated = next.tasks.filter((task) => instanceIds.includes(task.id));
        const result = describe(updated);
        setFeedback(result);
        if (result.tone === 'success') playSound();
        return next.tasks;
      } catch {
        setFeedback({ tone: 'error', message: 'Não deu para atualizar agora. Tente de novo.' });
        return null;
      }
    },
    [load, familyId, profile.uid, playSound],
  );

  return { data, feedback, run };
}
