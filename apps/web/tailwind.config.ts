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
        'primary-ink': 'var(--marca-pais-texto)',
        'on-primary': 'var(--texto-sobre-marca)',
        accent: 'var(--marca-crianca)',
        'accent-soft': 'var(--marca-crianca-suave)',
        'accent-ink': 'var(--marca-crianca-texto)',
        'on-accent': 'var(--texto-sobre-crianca)',
        help: 'var(--ajuda-principal)',
        'help-soft': 'var(--ajuda-suave)',
        'help-ink': 'var(--ajuda-texto)',
        'on-help': 'var(--texto-sobre-ajuda)',
        'achievement-bg': 'var(--conquista-suave)',
        'achievement-sol': 'var(--conquista-sol)',
        'achievement-text': 'var(--conquista-texto)',
        'warning-bg': 'var(--status-pendente-suave)',
        'warning-text': 'var(--status-pendente)',
        'period-morning': 'var(--periodo-manha)',
        'period-afternoon': 'var(--periodo-tarde)',
        'period-night': 'var(--periodo-noite)',
        'on-period-night': 'var(--periodo-noite-texto)',
      },
      borderRadius: {
        // Tokens "raio" do Figma: sm 8 · md 16 · lg 24 · total 999.
        sm: '8px',
        md: '16px',
        lg: '24px',
      },
      boxShadow: {
        card: '0 8px 24px rgb(31 28 25 / 0.08)',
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
