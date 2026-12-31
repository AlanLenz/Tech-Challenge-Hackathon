import { useId, type ReactNode } from 'react';
import { Icon } from './Icon';

export interface ChoiceGroupProps<T extends string | number | boolean> {
  legend: string;
  description?: string;
  /** Visual weight of the legend: a card title (preferences) or a field label (forms). */
  legendStyle?: 'title' | 'label';
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

/**
 * Figma "06 · Acessibilidade": pílulas, a escolhida em azul. Under the hood these are native
 * radios, so arrow keys, Space and screen reader semantics come for free. The chosen pill also
 * gets a check icon, so the state is never shown by color alone.
 */
export function ChoiceGroup<T extends string | number | boolean>({
  legend,
  description,
  legendStyle = 'title',
  value,
  options,
  onChange,
}: ChoiceGroupProps<T>) {
  const name = useId();
  const descriptionId = useId();
  return (
    <fieldset aria-describedby={description ? descriptionId : undefined} className="space-y-3">
      <legend
        className={
          legendStyle === 'title'
            ? 'font-display text-xl font-bold leading-7 text-ink'
            : 'text-base font-semibold leading-5 text-ink'
        }
      >
        {legend}
      </legend>
      {description ? (
        <p id={descriptionId} className="text-ink-muted">
          {description}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = value === option.value;
          return (
            <label
              key={String(option.value)}
              className={`focus-ring-within inline-flex min-h-[var(--touch-target)] cursor-pointer items-center gap-2 rounded-full border-2 px-5 text-base font-semibold leading-5 transition-colors duration-[var(--transition-duration)] ease-out ${
                checked
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-border bg-surface text-ink hover:bg-surface-muted'
              }`}
            >
              <input
                type="radio"
                name={name}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {checked ? <Icon name="check" className="h-[1.125em] w-[1.125em]" /> : null}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Same pills as ChoiceGroup, for picking several values (native checkboxes). */
export function CheckboxGroup<T extends string | number>({
  legend,
  values,
  options,
  onChange,
}: {
  legend: string;
  values: readonly T[];
  options: readonly { value: T; label: string }[];
  onChange: (values: T[]) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-base font-semibold leading-5 text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = values.includes(option.value);
          return (
            <label
              key={option.value}
              className={`focus-ring-within inline-flex min-h-[var(--touch-target)] cursor-pointer items-center gap-2 rounded-full border-2 px-5 text-base font-semibold leading-5 transition-colors duration-[var(--transition-duration)] ease-out ${
                checked
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-border bg-surface text-ink hover:bg-surface-muted'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() =>
                  onChange(
                    checked
                      ? values.filter((value) => value !== option.value)
                      : [...values, option.value],
                  )
                }
                className="sr-only"
              />
              {checked ? <Icon name="check" className="h-[1.125em] w-[1.125em]" /> : null}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Switch({
  label,
  checked,
  onChange,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex min-h-[var(--touch-target)] items-center justify-between gap-4">
      <label htmlFor={id} className="cursor-pointer font-semibold text-ink">
        {label}
      </label>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="switch"
      />
    </div>
  );
}
