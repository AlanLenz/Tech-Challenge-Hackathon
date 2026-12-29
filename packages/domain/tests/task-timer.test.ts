import { describe, expect, it } from 'vitest';
import { evaluateTaskTimer } from '../src/index.js';

describe('Task Visual Timer Evaluation (Scenario B)', () => {
  it('tracks countdown progress before reaching zero', () => {
    const state = evaluateTaskTimer({
      timerMinutes: 10,
      elapsedSeconds: 150,
      soundEnabled: true,
      reducedMotion: false,
    });

    expect(state).toEqual({
      totalSeconds: 600,
      remainingSeconds: 450,
      progressRatio: 0.25,
      isTimeUp: false,
      shouldEmitSoftWarning: false,
      shouldEmitSound: false,
      shouldAnimate: true,
      shouldFailTask: false,
    });
  });

  it('emits soft warning without failing task when timer reaches zero and respects stimulus preferences', () => {
    const silentReduced = evaluateTaskTimer({
      timerMinutes: 5,
      elapsedSeconds: 320,
      soundEnabled: false,
      reducedMotion: true,
    });

    expect(silentReduced.remainingSeconds).toBe(0);
    expect(silentReduced.progressRatio).toBe(1);
    expect(silentReduced.isTimeUp).toBe(true);
    expect(silentReduced.shouldEmitSoftWarning).toBe(true);
    expect(silentReduced.shouldEmitSound).toBe(false);
    expect(silentReduced.shouldAnimate).toBe(false);
    expect(silentReduced.shouldFailTask).toBe(false);
  });
});
