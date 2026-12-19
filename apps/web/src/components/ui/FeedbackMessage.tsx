import { Icon, type IconName } from './Icon';

export interface Feedback {
  /** `success` also plays the confirmation sound (when sounds are on). */
  tone: 'success' | 'info' | 'help' | 'error';
  message: string;
}

const TONES: Record<Feedback['tone'], { className: string; icon: IconName }> = {
  success: { className: 'bg-accent-soft text-accent-ink', icon: 'done' },
  info: { className: 'bg-primary-soft text-primary-ink', icon: 'check' },
  help: { className: 'bg-help-soft text-help-ink', icon: 'help' },
  error: { className: 'bg-warning-bg text-warning-text', icon: 'alert' },
};

/**
 * Figma "Feedback após cada ação": mensagem + ícone, anunciada ao leitor de tela.
 * It stays until the next action, so it never disappears before 5s.
 * The live region is always mounted so the first message is announced too.
 */
export function FeedbackMessage({ feedback }: { feedback: Feedback | null }) {
  const tone = feedback ? TONES[feedback.tone] : null;
  return (
    <div role="status" aria-live="polite">
      {feedback && tone ? (
        <p
          className={`flex items-center gap-3 rounded-md px-4 py-3 font-semibold ${tone.className}`}
        >
          <Icon name={tone.icon} />
          {feedback.message}
        </p>
      ) : null}
    </div>
  );
}
