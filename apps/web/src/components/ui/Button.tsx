import type { ButtonHTMLAttributes, Ref } from 'react';
import { Icon, type IconName } from './Icon';

// Figma "07 · Componentes / Botão": pílula, ícone + rótulo, borda de 2px nos estilos claros.
const VARIANTS = {
  /** Primário pais (Azul-céu). */
  primary: 'border-primary bg-primary text-on-primary hover:brightness-95',
  /** Primário criança (Verde-broto). */
  accent: 'border-accent bg-accent text-on-accent hover:brightness-95',
  secondary: 'border-border bg-surface text-ink hover:bg-surface-muted',
  /** "Preciso de ajuda": acolher, não alarmar. */
  help: 'border-help bg-help-soft text-help-ink hover:brightness-95',
} as const;

const SIZES = {
  /** Pais: 48px, Atkinson SemiBold 16/20, ícone 24px. */
  md: 'min-h-[var(--touch-target)] gap-2 px-6 py-2 text-base font-semibold leading-5',
  /** Criança: 64px, Nunito Bold 20/28, ícone 30px. */
  child: 'min-h-16 gap-2 px-6 py-3 font-display text-xl font-bold leading-7',
} as const;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  icon?: IconName;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-w-[var(--touch-target)] items-center justify-center rounded-full border-2 text-center transition-[filter,background-color] duration-[var(--transition-duration)] ease-out disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {icon ? <Icon name={icon} /> : null}
      {children}
    </button>
  );
}
