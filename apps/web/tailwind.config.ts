import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg-base)',
        surface: 'var(--bg-superficie)',
        'surface-muted': 'var(--bg-suave)',
        border: 'var(--borda-padrao)',
        ink: 'var(--texto-principal)',
        'ink-muted': 'var(--texto-secundario)',
        primary: 'var(--marca-pais)',
        'primary-soft': 'var(--marca-pais-suave)',
        'on-primary': 'var(--texto-sobre-marca)',
        accent: 'var(--marca-crianca)',
        'accent-soft': 'var(--marca-crianca-suave)',
        'on-accent': 'var(--texto-sobre-crianca)',
        help: 'var(--ajuda-principal)',
        'help-soft': 'var(--ajuda-suave)',
        'on-help': 'var(--texto-sobre-ajuda)',
        'achievement-bg': 'var(--conquista-suave)',
        'achievement-sol': 'var(--conquista-sol)',
        'achievement-text': 'var(--conquista-texto)',
        'warning-bg': 'var(--status-pendente-suave)',
        'warning-text': 'var(--status-pendente)',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        sans: ['var(--font-body)'],
      },
    },
  },
  plugins: [],
};

export default config;
