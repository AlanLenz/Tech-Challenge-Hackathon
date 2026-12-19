import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { TaskStatus } from '@parenting-tools/domain';
import { Button } from '@/components/ui/Button';
import { Drawer, Modal } from '@/components/ui/Dialog';
import { StatusBadge, TASK_STATUS_PRESENTATION } from '@/components/ui/StatusBadge';
import { TextField } from '@/components/ui/TextField';

describe('Button', () => {
  it('is reachable by Tab and activates with Enter and Space', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Salvar</Button>);

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Salvar' }));
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

describe('TextField', () => {
  it('links label, hint and error to the input', () => {
    render(<TextField label="Nome" hint="Como te chamam" error="Preencha o nome" />);
    const input = screen.getByRole('textbox', { name: 'Nome' });
    const description = input
      .getAttribute('aria-describedby')!
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent);

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(description).toEqual(['Como te chamam', 'Preencha o nome']);
  });
});

describe('StatusBadge', () => {
  it('shows an icon and a distinct text for every task status', () => {
    const statuses = Object.keys(TASK_STATUS_PRESENTATION) as TaskStatus[];
    const labels = statuses.map((status) => {
      const { container, unmount } = render(<StatusBadge status={status} />);
      expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
      const label = container.textContent;
      unmount();
      return label;
    });

    expect(labels.every(Boolean)).toBe(true);
    expect(new Set(labels).size).toBe(statuses.length);
  });
});

describe.each([
  ['Modal', Modal],
  ['Drawer', Drawer],
])('%s', (_name, Component) => {
  function Example() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Abrir</Button>
        <Component open={open} onClose={() => setOpen(false)} title="Janela">
          <TextField label="Recado" />
          <Button>Enviar</Button>
        </Component>
      </>
    );
  }

  it('traps focus, closes with Escape and returns focus to the opener', async () => {
    const user = userEvent.setup();
    const { container } = render(<Example />);
    const opener = screen.getByRole('button', { name: 'Abrir' });

    await user.tab();
    await user.keyboard('{Enter}');
    screen.getByRole('dialog', { name: 'Janela' });
    const close = screen.getByRole('button', { name: 'Fechar' });
    const send = screen.getByRole('button', { name: 'Enviar' });
    expect(document.activeElement).toBe(close);
    expect(container.hasAttribute('inert')).toBe(true);

    await user.tab({ shift: true });
    expect(document.activeElement).toBe(send);
    await user.tab();
    expect(document.activeElement).toBe(close);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(container.hasAttribute('inert')).toBe(false);
  });
});
