'use client';

import type { ReactNode } from 'react';
import { FONT_SCALES } from '@parenting-tools/design-tokens';
import { useAccessibility } from '@/accessibility/AccessibilityProvider';
import { useFeedbackSound } from '@/accessibility/useFeedbackSound';
import { Button } from './ui/Button';
import { ChoiceGroup, Switch } from './ui/ChoiceControls';

function Group({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-4 rounded-[20px] border-[length:var(--border-width)] border-border bg-surface p-6">
      {children}
    </div>
  );
}

const percent = (scale: number) => `${Math.round(scale * 100)}%`;

/** Figma "06 · Acessibilidade e personalização": one card per preference. */
export function AccessibilityPanel() {
  const { preferences, setPreference } = useAccessibility();
  const playSound = useFeedbackSound();

  return (
    <div className="space-y-4">
      <Group>
        <ChoiceGroup
          legend="Leitura"
          description="Tamanho da fonte em 4 níveis, multiplicando a escala do sistema."
          value={preferences.fontScale}
          options={FONT_SCALES.map((scale) => ({ value: scale, label: percent(scale) }))}
          onChange={(value) => setPreference('fontScale', value)}
        />
      </Group>

      <Group>
        <ChoiceGroup
          legend="Cores"
          description="Contraste padrão ou alto; tema claro ou escuro."
          value={preferences.highContrast}
          options={[
            { value: false, label: 'Contraste padrão' },
            { value: true, label: 'Alto contraste' },
          ]}
          onChange={(value) => setPreference('highContrast', value)}
        />
        <ChoiceGroup
          legend="Tema"
          legendStyle="label"
          value={preferences.theme}
          options={[
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Escuro' },
          ]}
          onChange={(value) => setPreference('theme', value)}
        />
      </Group>

      <Group>
        <ChoiceGroup
          legend="Fonte"
          description="Fonte padrão ou fonte de leitura facilitada para dislexia (Lexend)."
          value={preferences.dyslexiaFont}
          options={[
            { value: false, label: 'Padrão' },
            { value: true, label: 'Facilitada' },
          ]}
          onChange={(value) => setPreference('dyslexiaFont', value)}
        />
      </Group>

      <Group>
        <ChoiceGroup
          legend="Complexidade"
          description="Modo simples mostra uma coisa por tela; padrão mostra a linha do tempo completa."
          value={preferences.simpleMode}
          options={[
            { value: true, label: 'Simples' },
            { value: false, label: 'Padrão' },
          ]}
          onChange={(value) => setPreference('simpleMode', value)}
        />
      </Group>

      <Group>
        <fieldset className="space-y-2">
          <legend className="font-display text-xl font-bold leading-7 text-ink">
            Baixo estímulo
          </legend>
          <p className="pb-1 pt-3 text-ink-muted">
            Movimento reduzido e sons ligados ou desligados.
          </p>
          <Switch
            label="Movimento reduzido"
            checked={preferences.reducedMotion}
            onChange={(value) => setPreference('reducedMotion', value)}
          />
          <Switch
            label="Sons"
            checked={preferences.soundEnabled}
            onChange={(value) => setPreference('soundEnabled', value)}
          />
          <Button onClick={playSound} disabled={!preferences.soundEnabled}>
            Testar som
          </Button>
        </fieldset>
      </Group>
    </div>
  );
}
