import { useId, type InputHTMLAttributes, type Ref } from 'react';
import { Icon } from './Icon';

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

/** Errors use Laranja-calma with an icon: never red, never color alone. */
export function TextField({ label, hint, error, id, className = '', ...props }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block text-base font-semibold leading-5 text-ink">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`min-h-[var(--touch-target)] w-full rounded-md border-2 bg-surface px-4 py-2 text-base text-ink placeholder:text-ink-muted ${
          error ? 'border-warning-text' : 'border-ink-muted'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p id={errorId} className="flex items-center gap-2 text-sm font-semibold text-warning-text">
          <Icon name="alert" className="h-[1.25em] w-[1.25em]" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
