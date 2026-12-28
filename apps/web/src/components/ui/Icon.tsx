import {
  Accessibility,
  Backpack,
  Bed,
  Blocks,
  BookOpen,
  Calendar,
  Check,
  CheckCheck,
  CircleAlert,
  CircleCheck,
  Clock,
  Copy,
  Hand,
  History,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Moon,
  Pause,
  PencilLine,
  Play,
  Plus,
  SkipForward,
  Smile,
  Sprout,
  Star,
  Sun,
  Sunset,
  TimerOff,
  Undo2,
  UserPlus,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';

// Figma "05 · Ícones": Lucide, traço de 2px com pontas arredondadas, grade de 24px.
const ICONS = {
  accessibility: Accessibility,
  alert: CircleAlert,
  backpack: Backpack,
  bed: Bed,
  blocks: Blocks,
  book: BookOpen,
  calendar: Calendar,
  check: Check,
  'check-double': CheckCheck,
  close: X,
  copy: Copy,
  done: CircleCheck,
  family: Users,
  help: Hand,
  history: History,
  key: KeyRound,
  lock: Lock,
  login: LogIn,
  logout: LogOut,
  mail: Mail,
  morning: Sun,
  afternoon: Sunset,
  night: Moon,
  pause: Pause,
  pencil: PencilLine,
  play: Play,
  plus: Plus,
  skip: SkipForward,
  smile: Smile,
  sprout: Sprout,
  star: Star,
  timer: Clock,
  'timer-off': TimerOff,
  undo: Undo2,
  'user-plus': UserPlus,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function isIconName(value: string): value is IconName {
  return value in ICONS;
}

/**
 * Decorative only: always render next to text, or inside a control with an accessible name.
 * Sizes in `em` so icons follow the reading-size preference.
 */
export function Icon({
  name,
  className = 'h-[1.5em] w-[1.5em]',
  strokeWidth = 2,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  const Component = ICONS[name];
  return (
    <Component
      className={`shrink-0 ${className}`}
      strokeWidth={strokeWidth}
      aria-hidden="true"
      focusable="false"
      data-icon={name}
    />
  );
}
