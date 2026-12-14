import type { AccessibilityPreferences, MemberRole } from '@parenting-tools/domain';

export const PRODUCT_IDENTITY = {
  name: 'Autonominhos',
  wordmarkLowercase: 'autonominhos',
  tagline: 'Crescer fazendo.',
  subtitle:
    'Rotina, escola e autonomia das crianças num só lugar, com motivação no lugar de cobrança.',
  organization: 'Hackathon FIAP POSTECH · Parenting Tools',
  ageRange: '6 a 18 anos',
} as const;

export interface DemoPersona {
  id: string;
  name: string;
  role: MemberRole;
  age?: number;
  summary: string;
  pin?: string;
  accessibilityPrefs?: AccessibilityPreferences;
}

export const FAMILIA_SILVA_PERSONAS: readonly DemoPersona[] = [
  {
    id: 'ana-silva',
    name: 'Ana Silva',
    role: 'GUARDIAN',
    summary:
      'Responsável 1 — organiza rotinas, cria tarefas recorrentes e acompanha a agenda da FIAP School na Web.',
  },
  {
    id: 'bruno-silva',
    name: 'Bruno Silva',
    role: 'GUARDIAN',
    summary:
      'Responsável 2 — convidado via código, confirma tarefas em lote na Web ou acompanha alertas no Mobile.',
  },
  {
    id: 'lucas',
    name: 'Lucas Silva',
    role: 'CHILD',
    age: 7,
    pin: '1234',
    summary: '7 anos · Modo Simples (uma coisa por tela), fonte 130% e Lexend para dislexia.',
    accessibilityPrefs: {
      fontScale: 1.3,
      theme: 'light',
      highContrast: false,
      dyslexiaFont: true,
      simpleMode: true,
      reducedMotion: false,
      soundEnabled: true,
    },
  },
  {
    id: 'marina',
    name: 'Marina Silva',
    role: 'CHILD',
    age: 13,
    pin: '5678',
    summary: '13 anos · Modo Padrão com Atkinson Hyperlegible Next, linha do tempo e habilidades.',
    accessibilityPrefs: {
      fontScale: 1,
      theme: 'light',
      highContrast: false,
      dyslexiaFont: false,
      simpleMode: false,
      reducedMotion: false,
      soundEnabled: true,
    },
  },
];
