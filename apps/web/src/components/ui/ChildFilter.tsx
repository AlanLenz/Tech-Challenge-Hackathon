import { Button } from './Button';

/** Pills to narrow a panel to one child. `null` means everyone. */
export function ChildFilter({
  options,
  value,
  onChange,
}: {
  options: readonly { id: string | null; label: string }[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  return (
    <div role="group" aria-label="Filtrar por criança" className="flex flex-wrap gap-2">
      {options.map((option) => {
        const pressed = value === option.id;
        return (
          <Button
            key={option.id ?? 'all'}
            variant={pressed ? 'primary' : 'secondary'}
            icon={pressed ? 'check' : undefined}
            aria-pressed={pressed}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}
