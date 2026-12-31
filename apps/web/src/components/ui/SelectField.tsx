import { useId, type SelectHTMLAttributes } from 'react';

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: readonly { value: string; label: string }[];
}

/** Native select styled like TextField. */
export function SelectField({ label, options, id, className = '', ...props }: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  return (
    <div className="space-y-2">
      <label htmlFor={selectId} className="block text-base font-semibold leading-5 text-ink">
        {label}
      </label>
      <select
        id={selectId}
        className={`min-h-[var(--touch-target)] w-full rounded-md border-2 border-ink-muted bg-surface px-4 py-2 text-base text-ink ${className}`}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
