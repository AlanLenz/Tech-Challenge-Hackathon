'use client';

import { useCallback, useRef } from 'react';
import { useAccessibility } from './AccessibilityProvider';

/** Short confirmation chime, synthesized so no audio asset is needed. Silent when disabled. */
export function useFeedbackSound(): () => void {
  const { preferences } = useAccessibility();
  const contextRef = useRef<AudioContext | null>(null);

  return useCallback(() => {
    if (!preferences.soundEnabled || typeof window.AudioContext === 'undefined') return;

    const audio = (contextRef.current ??= new window.AudioContext());
    void audio.resume();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = 660;
    gain.gain.setValueAtTime(0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.25);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + 0.25);
  }, [preferences.soundEnabled]);
}
