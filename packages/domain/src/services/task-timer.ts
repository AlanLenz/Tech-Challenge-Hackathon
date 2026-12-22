export interface TaskTimerEvaluationInput {
  timerMinutes: number;
  elapsedSeconds: number;
  soundEnabled: boolean;
  reducedMotion: boolean;
}

export interface TaskTimerEvaluation {
  totalSeconds: number;
  remainingSeconds: number;
  progressRatio: number;
  isTimeUp: boolean;
  shouldEmitSoftWarning: boolean;
  shouldEmitSound: boolean;
  shouldAnimate: boolean;
  /** Scenario B: timer expiration NEVER auto-fails the task. */
  shouldFailTask: false;
}

/**
 * Scenario B: Pure visual timer evaluation.
 * When elapsedSeconds reaches or exceeds totalSeconds, emits a soft warning
 * respecting accessibility stimulus preferences without failing the task.
 */
export function evaluateTaskTimer(input: TaskTimerEvaluationInput): TaskTimerEvaluation {
  const safeMinutes = Math.max(0, input.timerMinutes);
  const totalSeconds = Math.round(safeMinutes * 60);
  const safeElapsed = Math.max(0, input.elapsedSeconds);
  const remainingSeconds = Math.max(0, totalSeconds - safeElapsed);
  const progressRatio = totalSeconds === 0 ? 1 : Math.min(1, safeElapsed / totalSeconds);
  const isTimeUp = totalSeconds > 0 ? safeElapsed >= totalSeconds : true;

  return {
    totalSeconds,
    remainingSeconds,
    progressRatio,
    isTimeUp,
    shouldEmitSoftWarning: isTimeUp,
    shouldEmitSound: isTimeUp && input.soundEnabled,
    shouldAnimate: !input.reducedMotion,
    shouldFailTask: false,
  };
}
