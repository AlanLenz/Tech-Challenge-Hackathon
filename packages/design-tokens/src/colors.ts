export type ThemeVariant = 'light' | 'dark' | 'high-contrast-light' | 'high-contrast-dark';

export interface ColorPalette {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  /** Guardian / Parents brand token (Azul-céu). */
  primary: string;
  onPrimary: string;
  primarySoft: string;
  /** Guardian brand color for text and icons on `primarySoft` (AA in every theme). */
  primaryOnSoft: string;
  /** Child brand token & done state (Verde-broto). */
  accent: string;
  onAccent: string;
  accentSoft: string;
  /** Child brand color for text and icons on `accentSoft`. */
  accentOnSoft: string;
  /** "Preciso de ajuda" supportive action token (Lilás-ajuda). */
  help: string;
  onHelp: string;
  helpSoft: string;
  /** Help color for text and icons on `helpSoft`. */
  helpOnSoft: string;
  /** Achievement & rewards fill (Amarelo-sol — fill only on light backgrounds). */
  achievementBg: string;
  achievementSolid: string;
  achievementText: string;
  /** Pending / calm system error token (Laranja-calma — never red). */
  warningBg: string;
  warningText: string;
  /** Alias preserved for semantic callers; uses calm orange instead of red. */
  dangerBg: string;
  dangerText: string;
  focusRing: string;
  /** Day period chips for "Meu Dia". */
  periodMorning: string;
  periodAfternoon: string;
  periodNight: string;
  periodNightText: string;
}

export const PRIMITIVE_COLORS = {
  verde: {
    50: '#E8F5EE',
    100: '#C9E8D6',
    300: '#6FBF92',
    500: '#2F8F5B',
    600: '#237A4C',
    800: '#174F31',
    900: '#0F3D24',
  },
  azul: {
    50: '#EAF0FC',
    100: '#CFDDF8',
    300: '#8FB0F0',
    500: '#3A6FD8',
    700: '#2550A8',
    900: '#142E63',
  },
  sol: {
    100: '#FFF1CC',
    300: '#FAD27A',
    500: '#F5B83D',
    700: '#8A5A00',
  },
  lilas: {
    100: '#ECE6FA',
    300: '#BBA8EC',
    600: '#7457C9',
    800: '#4A3290',
  },
  laranja: {
    100: '#FDE6D6',
    300: '#F4A87A',
    700: '#A8481A',
    900: '#632508',
  },
  neutro: {
    0: '#FFFFFF',
    50: '#FBF8F3',
    100: '#F3EEE6',
    200: '#E4DDD2',
    400: '#A39B8F',
    600: '#635C52',
    700: '#4A453E',
    800: '#2E2A26',
    900: '#1F1C19',
    950: '#141210',
    1000: '#000000',
  },
  periodo: {
    manha: '#FFE9B8',
    tarde: '#CFE6FF',
    noite: '#3B3A6B',
  },
} as const;

export const COLOR_PALETTES: Record<ThemeVariant, ColorPalette> = {
  light: {
    background: PRIMITIVE_COLORS.neutro[50],
    surface: PRIMITIVE_COLORS.neutro[0],
    surfaceMuted: PRIMITIVE_COLORS.neutro[100],
    border: PRIMITIVE_COLORS.neutro[200],
    textPrimary: PRIMITIVE_COLORS.neutro[900],
    textSecondary: PRIMITIVE_COLORS.neutro[600],
    primary: PRIMITIVE_COLORS.azul[500],
    onPrimary: PRIMITIVE_COLORS.neutro[0],
    primarySoft: PRIMITIVE_COLORS.azul[50],
    primaryOnSoft: PRIMITIVE_COLORS.azul[700],
    accent: PRIMITIVE_COLORS.verde[600],
    onAccent: PRIMITIVE_COLORS.neutro[0],
    accentSoft: PRIMITIVE_COLORS.verde[50],
    accentOnSoft: PRIMITIVE_COLORS.verde[600],
    help: PRIMITIVE_COLORS.lilas[600],
    onHelp: PRIMITIVE_COLORS.neutro[0],
    helpSoft: PRIMITIVE_COLORS.lilas[100],
    helpOnSoft: PRIMITIVE_COLORS.lilas[800],
    achievementBg: PRIMITIVE_COLORS.sol[100],
    achievementSolid: PRIMITIVE_COLORS.sol[500],
    achievementText: PRIMITIVE_COLORS.sol[700],
    warningBg: PRIMITIVE_COLORS.laranja[100],
    warningText: PRIMITIVE_COLORS.laranja[700],
    dangerBg: PRIMITIVE_COLORS.laranja[100],
    dangerText: PRIMITIVE_COLORS.laranja[700],
    focusRing: PRIMITIVE_COLORS.azul[500],
    periodMorning: PRIMITIVE_COLORS.periodo.manha,
    periodAfternoon: PRIMITIVE_COLORS.periodo.tarde,
    periodNight: PRIMITIVE_COLORS.periodo.noite,
    periodNightText: PRIMITIVE_COLORS.neutro[0],
  },
  dark: {
    background: PRIMITIVE_COLORS.neutro[950],
    surface: PRIMITIVE_COLORS.neutro[900],
    surfaceMuted: PRIMITIVE_COLORS.neutro[800],
    border: PRIMITIVE_COLORS.neutro[700],
    textPrimary: PRIMITIVE_COLORS.neutro[50],
    textSecondary: PRIMITIVE_COLORS.neutro[200],
    primary: PRIMITIVE_COLORS.azul[300],
    onPrimary: PRIMITIVE_COLORS.neutro[950],
    primarySoft: PRIMITIVE_COLORS.azul[900],
    primaryOnSoft: PRIMITIVE_COLORS.azul[300],
    accent: PRIMITIVE_COLORS.verde[300],
    onAccent: PRIMITIVE_COLORS.neutro[950],
    accentSoft: PRIMITIVE_COLORS.verde[900],
    accentOnSoft: PRIMITIVE_COLORS.verde[300],
    help: PRIMITIVE_COLORS.lilas[300],
    onHelp: PRIMITIVE_COLORS.neutro[950],
    helpSoft: PRIMITIVE_COLORS.lilas[800],
    helpOnSoft: PRIMITIVE_COLORS.lilas[300],
    achievementBg: PRIMITIVE_COLORS.neutro[800],
    achievementSolid: PRIMITIVE_COLORS.sol[500],
    achievementText: PRIMITIVE_COLORS.sol[300],
    warningBg: PRIMITIVE_COLORS.neutro[800],
    warningText: PRIMITIVE_COLORS.laranja[300],
    dangerBg: PRIMITIVE_COLORS.neutro[800],
    dangerText: PRIMITIVE_COLORS.laranja[300],
    focusRing: PRIMITIVE_COLORS.azul[300],
    periodMorning: PRIMITIVE_COLORS.neutro[800],
    periodAfternoon: PRIMITIVE_COLORS.azul[900],
    periodNight: PRIMITIVE_COLORS.periodo.noite,
    periodNightText: PRIMITIVE_COLORS.neutro[50],
  },
  'high-contrast-light': {
    background: PRIMITIVE_COLORS.neutro[0],
    surface: PRIMITIVE_COLORS.neutro[0],
    surfaceMuted: PRIMITIVE_COLORS.neutro[100],
    border: PRIMITIVE_COLORS.neutro[1000],
    textPrimary: PRIMITIVE_COLORS.neutro[1000],
    textSecondary: PRIMITIVE_COLORS.neutro[900],
    primary: PRIMITIVE_COLORS.azul[900],
    onPrimary: PRIMITIVE_COLORS.neutro[0],
    primarySoft: PRIMITIVE_COLORS.azul[50],
    primaryOnSoft: PRIMITIVE_COLORS.azul[900],
    accent: PRIMITIVE_COLORS.verde[800],
    onAccent: PRIMITIVE_COLORS.neutro[0],
    accentSoft: PRIMITIVE_COLORS.verde[50],
    accentOnSoft: PRIMITIVE_COLORS.verde[800],
    help: PRIMITIVE_COLORS.lilas[800],
    onHelp: PRIMITIVE_COLORS.neutro[0],
    helpSoft: PRIMITIVE_COLORS.lilas[100],
    helpOnSoft: PRIMITIVE_COLORS.lilas[800],
    achievementBg: PRIMITIVE_COLORS.sol[100],
    achievementSolid: PRIMITIVE_COLORS.sol[500],
    achievementText: PRIMITIVE_COLORS.laranja[900],
    warningBg: PRIMITIVE_COLORS.laranja[100],
    warningText: PRIMITIVE_COLORS.laranja[900],
    dangerBg: PRIMITIVE_COLORS.laranja[100],
    dangerText: PRIMITIVE_COLORS.laranja[900],
    focusRing: PRIMITIVE_COLORS.neutro[1000],
    periodMorning: PRIMITIVE_COLORS.periodo.manha,
    periodAfternoon: PRIMITIVE_COLORS.periodo.tarde,
    periodNight: PRIMITIVE_COLORS.periodo.noite,
    periodNightText: PRIMITIVE_COLORS.neutro[0],
  },
  'high-contrast-dark': {
    background: PRIMITIVE_COLORS.neutro[1000],
    surface: PRIMITIVE_COLORS.neutro[950],
    surfaceMuted: PRIMITIVE_COLORS.neutro[900],
    border: PRIMITIVE_COLORS.neutro[0],
    textPrimary: PRIMITIVE_COLORS.neutro[0],
    textSecondary: PRIMITIVE_COLORS.neutro[100],
    primary: PRIMITIVE_COLORS.azul[100],
    onPrimary: PRIMITIVE_COLORS.neutro[1000],
    primarySoft: PRIMITIVE_COLORS.azul[900],
    primaryOnSoft: PRIMITIVE_COLORS.azul[100],
    accent: PRIMITIVE_COLORS.verde[100],
    onAccent: PRIMITIVE_COLORS.neutro[1000],
    accentSoft: PRIMITIVE_COLORS.verde[900],
    accentOnSoft: PRIMITIVE_COLORS.verde[100],
    help: PRIMITIVE_COLORS.lilas[100],
    onHelp: PRIMITIVE_COLORS.neutro[1000],
    helpSoft: PRIMITIVE_COLORS.lilas[800],
    helpOnSoft: PRIMITIVE_COLORS.lilas[100],
    achievementBg: PRIMITIVE_COLORS.neutro[900],
    achievementSolid: PRIMITIVE_COLORS.sol[500],
    achievementText: PRIMITIVE_COLORS.sol[100],
    warningBg: PRIMITIVE_COLORS.neutro[900],
    warningText: PRIMITIVE_COLORS.laranja[100],
    dangerBg: PRIMITIVE_COLORS.neutro[900],
    dangerText: PRIMITIVE_COLORS.laranja[100],
    focusRing: PRIMITIVE_COLORS.sol[500],
    periodMorning: PRIMITIVE_COLORS.neutro[900],
    periodAfternoon: PRIMITIVE_COLORS.azul[900],
    periodNight: PRIMITIVE_COLORS.periodo.noite,
    periodNightText: PRIMITIVE_COLORS.neutro[0],
  },
};

export function resolveThemeVariant(theme: 'light' | 'dark', highContrast: boolean): ThemeVariant {
  if (highContrast) {
    return theme === 'dark' ? 'high-contrast-dark' : 'high-contrast-light';
  }
  return theme;
}

export function resolveColorPalette(theme: 'light' | 'dark', highContrast: boolean): ColorPalette {
  return COLOR_PALETTES[resolveThemeVariant(theme, highContrast)];
}

function channelLuminance(value: number): number {
  const srgb = value / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function getRelativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

/**
 * Computes WCAG 2.2 contrast ratio between two hex colors (1 to 21).
 */
export function getContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = getRelativeLuminance(foregroundHex);
  const l2 = getRelativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
