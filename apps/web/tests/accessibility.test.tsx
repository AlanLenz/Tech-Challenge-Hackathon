import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AccessibilityProvider } from '@/accessibility/AccessibilityProvider';
import { AccessibilityPanel } from '@/components/AccessibilityPanel';
import { AppShell } from '@/components/AppShell';

const root = document.documentElement;

describe('AccessibilityProvider', () => {
  it('applies each of the five preferences to the document as soon as it changes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <AccessibilityProvider onPreferenceChange={onChange}>
        <AccessibilityPanel />
      </AccessibilityProvider>,
    );
    const click = (role: string, name: string) => user.click(screen.getByRole(role, { name }));

    for (const size of ['115%', '130%', '150%', '100%']) {
      await click('radio', size);
      expect(root.style.fontSize).toBe(size);
    }

    const lightBackground = root.style.getPropertyValue('--bg-base');
    await click('radio', 'Escuro');
    expect(root.dataset.theme).toBe('dark');
    const darkBackground = root.style.getPropertyValue('--bg-base');
    expect(darkBackground).not.toBe(lightBackground);
    await click('radio', 'Alto contraste');
    expect(root.dataset.contrast).toBe('high');
    expect(root.style.getPropertyValue('--bg-base')).not.toBe(darkBackground);

    await click('radio', 'Facilitada');
    expect(root.style.getPropertyValue('--font-body')).toContain('Lexend');

    await click('radio', 'Simples');
    expect(root.dataset.mode).toBe('simple');

    await click('switch', 'Movimento reduzido');
    expect(root.dataset.motion).toBe('reduced');
    await click('switch', 'Sons');
    expect(root.dataset.sound).toBe('off');
    expect(onChange).toHaveBeenLastCalledWith({ soundEnabled: false });
  });

  it('lets the keyboard operate the option pills and switches', async () => {
    const user = userEvent.setup();
    render(
      <AccessibilityProvider>
        <AccessibilityPanel />
      </AccessibilityProvider>,
    );

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: '100%' }));
    await user.keyboard('{ArrowRight}');
    expect(root.style.fontSize).toBe('115%');

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Contraste padrão' }));
    await user.keyboard('{ArrowRight}');
    expect(root.dataset.contrast).toBe('high');

    screen.getByRole('switch', { name: 'Movimento reduzido' }).focus();
    await user.keyboard(' ');
    expect(root.dataset.motion).toBe('reduced');
  });
});

describe('AppShell with in-memory repositories', () => {
  const openShell = async () => {
    const user = userEvent.setup();
    render(<AppShell />);
    await screen.findByRole('heading', { name: 'Painel da família' });
    return { user, select: screen.getByRole('combobox', { name: /Ver como/ }) };
  };

  it('loads and persists the preferences of each profile', async () => {
    const { user, select } = await openShell();

    await user.selectOptions(select, 'lucas');
    await waitFor(() => expect(root.style.fontSize).toBe('130%'));
    expect(root.dataset.mode).toBe('simple');

    await user.click(screen.getByRole('button', { name: 'Preferências' }));
    await user.click(screen.getByRole('radio', { name: '150%' }));
    await user.keyboard('{Escape}');

    await user.selectOptions(select, 'marina');
    await waitFor(() => expect(root.style.fontSize).toBe('100%'));
    await user.selectOptions(select, 'lucas');
    await waitFor(() => expect(root.style.fontSize).toBe('150%'));
  });

  it('runs a help request by keyboard and keeps focus on the task card', async () => {
    const { user, select } = await openShell();
    await user.selectOptions(select, 'marina');
    const card = await screen.findByRole('article', { name: 'Preparar a mochila' });

    within(card).getByRole('button', { name: 'Continuar' }).focus();
    await user.keyboard('{Enter}');
    const help = await within(card).findByRole('button', { name: 'Preciso de ajuda' });
    const heading = within(card).getByRole('heading', { name: 'Preparar a mochila' });
    expect(document.activeElement).toBe(heading);

    help.focus();
    await user.keyboard('{Enter}');
    screen.getByRole('dialog', { name: 'Preciso de ajuda' });
    screen.getByRole('button', { name: 'Enviar pedido' }).focus();
    await user.keyboard('{Enter}');

    await within(card).findByText('Pediu ajuda');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(heading);
    expect(screen.getAllByRole('status').map((item) => item.textContent)).toContain(
      'Pedido enviado! A Ana já foi avisada.',
    );
  });

  it('lets a guardian approve from the queue and records it in the history', async () => {
    const { user } = await openShell();

    await user.click(screen.getByRole('button', { name: 'Aprovar Fazer a lição de matemática' }));

    await screen.findByText('Aprovado! Marina ganhou 20 pontos.');
    screen.getByText('Tudo em dia! Nada esperando confirmação.');
    screen.getAllByText(/Ana aprovou “Fazer a lição de matemática”/);
    expect(document.activeElement).toBe(
      screen.getByRole('heading', { name: 'Fila de confirmação' }),
    );
  });
});
