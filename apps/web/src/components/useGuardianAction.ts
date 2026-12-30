'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFeedbackSound } from '@/accessibility/useFeedbackSound';
import type { Feedback } from './ui/FeedbackMessage';

/**
 * Loads a guardian read model and runs decisions on it. While one is running further clicks are
 * ignored; the use cases are idempotent anyway, so points are never credited twice.
 */
export function useGuardianAction<T>(load: () => Promise<T>) {
  const playSound = useFeedbackSound();
  const [data, setData] = useState<T | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const running = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void load().then((next) => {
      if (!cancelled) setData(next);
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const act = useCallback(
    async (action: (nowIso: string) => Promise<Feedback>): Promise<void> => {
      if (running.current) return;
      running.current = true;
      let result: Feedback;
      try {
        result = await action(new Date().toISOString());
      } catch {
        result = { tone: 'error', message: 'Não deu para atualizar agora. Tente de novo.' };
      }
      // Reload even after a failure: someone else may have changed what is on screen.
      setData(await load());
      setFeedback(result);
      if (result.tone === 'success') playSound();
      running.current = false;
    },
    [load, playSound],
  );

  return { data, feedback, setFeedback, act };
}
