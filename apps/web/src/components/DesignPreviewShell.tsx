'use client';

import { useState, type CSSProperties } from 'react';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  type AccessibilityPreferences,
  type FontScale,
} from '@parenting-tools/domain';
import {
  buildThemeCssVariables,
  FAMILIA_SILVA_PERSONAS,
  FONT_SCALES,
  FONT_SCALE_LABELS,
  PRODUCT_IDENTITY,
} from '@parenting-tools/design-tokens';
import { AutonominhosLogo } from './AutonominhosLogo';

export function DesignPreviewShell() {
  const [prefs, setPrefs] = useState<AccessibilityPreferences>(DEFAULT_ACCESSIBILITY_PREFERENCES);

  const cssVars = buildThemeCssVariables(prefs) as CSSProperties;

  const updatePref = <K extends keyof AccessibilityPreferences>(
    key: K,
    value: AccessibilityPreferences[K],
  ) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div
      style={{
        ...cssVars,
        fontSize: `${16 * prefs.fontScale}px`,
        letterSpacing: prefs.dyslexiaFont ? '0.03em' : '0em',
        lineHeight: prefs.dyslexiaFont ? 1.75 : 1.5,
        transitionDuration: prefs.reducedMotion ? '0ms' : '250ms',
      }}
      className="min-h-screen bg-bg font-sans text-ink transition-colors"
    >
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="space-y-1">
            <AutonominhosLogo />
            <p className="text-sm font-medium text-ink-muted">{PRODUCT_IDENTITY.organization}</p>
          </div>
          <span className="rounded-full bg-primary-soft px-4 py-1.5 text-sm font-semibold text-primary">
            Área dos Pais · {PRODUCT_IDENTITY.ageRange}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-10 px-6 py-10">
        <section aria-labelledby="hero-heading" className="space-y-3">
          <h1
            id="hero-heading"
            className="font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl"
          >
            {PRODUCT_IDENTITY.tagline}
          </h1>
          <p className="max-w-2xl text-base text-ink-muted">{PRODUCT_IDENTITY.subtitle}</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <span className="rounded-full bg-accent-soft px-3.5 py-1.5 text-sm font-semibold text-accent">
              Feito · Verde-broto
            </span>
            <span className="rounded-full bg-primary-soft px-3.5 py-1.5 text-sm font-semibold text-primary">
              Pais · Azul-céu
            </span>
            <span className="rounded-full bg-help-soft px-3.5 py-1.5 text-sm font-semibold text-help">
              Preciso de ajuda · Lilás-ajuda
            </span>
            <span className="rounded-full bg-warning-bg px-3.5 py-1.5 text-sm font-semibold text-warning-text">
              Pendente · Laranja-calma
            </span>
            <span className="rounded-full bg-achievement-bg px-3.5 py-1.5 text-sm font-semibold text-achievement-text">
              Conquistas · Sol
            </span>
          </div>
        </section>

        <section
          aria-labelledby="a11y-controls-heading"
          className="rounded-3xl border border-border bg-surface p-6"
        >
          <h2 id="a11y-controls-heading" className="mb-4 font-display text-xl font-bold text-ink">
            Acessibilidade e Personalização (5 Preferências)
          </h2>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold text-ink">1. Tamanho de leitura</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Escala de fonte">
                {FONT_SCALES.map((scale: FontScale) => {
                  const active = prefs.fontScale === scale;
                  return (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => updatePref('fontScale', scale)}
                      aria-pressed={active}
                      className={`min-h-[48px] rounded-full border border-border px-4 py-2 text-sm font-semibold ${
                        active ? 'bg-primary text-on-primary' : 'bg-surface-muted text-ink'
                      }`}
                    >
                      {FONT_SCALE_LABELS[scale].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold text-ink">2. Tema e Alto Contraste</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => updatePref('theme', prefs.theme === 'light' ? 'dark' : 'light')}
                  aria-pressed={prefs.theme === 'dark'}
                  className="min-h-[48px] rounded-full border border-border bg-surface-muted px-4 py-2 text-sm font-semibold text-ink"
                >
                  Tema: {prefs.theme === 'light' ? 'Claro' : 'Escuro'}
                </button>
                <button
                  type="button"
                  onClick={() => updatePref('highContrast', !prefs.highContrast)}
                  aria-pressed={prefs.highContrast}
                  className={`min-h-[48px] rounded-full border border-border px-4 py-2 text-sm font-semibold ${
                    prefs.highContrast ? 'bg-accent text-on-accent' : 'bg-surface-muted text-ink'
                  }`}
                >
                  Alto Contraste (AAA): {prefs.highContrast ? 'Ativo' : 'Padrão'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 md:col-span-2">
              <button
                type="button"
                onClick={() => updatePref('dyslexiaFont', !prefs.dyslexiaFont)}
                aria-pressed={prefs.dyslexiaFont}
                className={`min-h-[48px] rounded-full border border-border px-4 py-2 text-sm font-semibold ${
                  prefs.dyslexiaFont ? 'bg-primary text-on-primary' : 'bg-surface-muted text-ink'
                }`}
              >
                3. Fonte Dislexia (Lexend): {prefs.dyslexiaFont ? 'Ativa' : 'Atkinson Padrão'}
              </button>

              <button
                type="button"
                onClick={() => updatePref('simpleMode', !prefs.simpleMode)}
                aria-pressed={prefs.simpleMode}
                className={`min-h-[48px] rounded-full border border-border px-4 py-2 text-sm font-semibold ${
                  prefs.simpleMode ? 'bg-accent text-on-accent' : 'bg-surface-muted text-ink'
                }`}
              >
                4. Modo Simples: {prefs.simpleMode ? 'Uma coisa por tela' : 'Padrão'}
              </button>

              <button
                type="button"
                onClick={() => updatePref('reducedMotion', !prefs.reducedMotion)}
                aria-pressed={prefs.reducedMotion}
                className={`min-h-[48px] rounded-full border border-border px-4 py-2 text-sm font-semibold ${
                  prefs.reducedMotion ? 'bg-help text-on-help' : 'bg-surface-muted text-ink'
                }`}
              >
                5. Baixo Estímulo (Movimento): {prefs.reducedMotion ? '0ms Fade' : 'Suave (250ms)'}
              </button>
            </div>
          </div>
        </section>

        <section aria-labelledby="personas-heading" className="space-y-4">
          <h2 id="personas-heading" className="font-display text-2xl font-bold text-ink">
            Personas de Demonstração — Família Silva
          </h2>
          <div className={`grid gap-4 ${prefs.simpleMode ? 'grid-cols-1' : 'md:grid-cols-2'}`}>
            {FAMILIA_SILVA_PERSONAS.map((persona) => (
              <article key={persona.id} className="rounded-3xl border border-border bg-surface p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-ink">{persona.name}</h3>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      persona.role === 'GUARDIAN'
                        ? 'bg-primary-soft text-primary'
                        : 'bg-accent-soft text-accent'
                    }`}
                  >
                    {persona.role === 'GUARDIAN' ? 'Responsável' : `Criança · ${persona.age} anos`}
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-muted">{persona.summary}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
