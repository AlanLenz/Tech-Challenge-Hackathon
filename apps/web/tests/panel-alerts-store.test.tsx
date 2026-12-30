import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppShell } from '@/components/AppShell';

const APPROVE_MATH = 'Aprovar Fazer a lição de matemática';

async function start(section?: string) {
  const user = userEvent.setup();
  render(<AppShell />);
  if (section) await user.click(await screen.findByRole('button', { name: section }));
  return user;
}

const dialog = () => within(screen.getByRole('dialog'));

describe('Painel semanal e fila de confirmação', () => {
  it('credits once on a double click and records who approved', async () => {
    const user = await start();
    await user.dblClick(await screen.findByRole('button', { name: APPROVE_MATH }));
    expect(await screen.findByText('Aprovado! Marina ganhou 20 pontos.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: APPROVE_MATH })).toBeNull();
    expect(screen.getAllByText(/Ana aprovou “Fazer a lição de matemática”/).length).toBeGreaterThan(
      0,
    );

    await user.click(screen.getByRole('button', { name: 'Loja e evolução' }));
    await user.click(await screen.findByRole('radio', { name: 'Marina' }));
    // Four past days (30 each) plus today's 20, never 40.
    const points = within(await screen.findByRole('list', { name: 'Pontos de Marina' }));
    expect(points.getByText('140')).toBeTruthy();
  });

  it('asks for an adjustment that the child can read', async () => {
    const user = await start();
    await user.click(
      await screen.findByRole('button', { name: 'Pedir ajuste em Fazer a lição de matemática' }),
    );
    await user.click(dialog().getByRole('button', { name: 'Enviar pedido de ajuste' }));
    expect(dialog().getByText('Escreva o motivo.')).toBeTruthy();
    await user.type(dialog().getByRole('textbox'), 'Falta o exercício 3');
    await user.click(dialog().getByRole('button', { name: 'Enviar pedido de ajuste' }));
    expect(await screen.findByText('Pedido de ajuste enviado para Marina.')).toBeTruthy();

    await user.selectOptions(screen.getByRole('combobox', { name: /Ver como/ }), 'marina');
    expect(await screen.findByText('Pedido de ajuste: Falta o exercício 3')).toBeTruthy();
  });

  it('reverts an approval, showing the reversal in history and ledger', async () => {
    const user = await start();
    await user.click(await screen.findByRole('button', { name: APPROVE_MATH }));
    await screen.findByText('Aprovado! Marina ganhou 20 pontos.');
    await user.click(
      screen.getAllByRole('button', { name: 'Estornar Fazer a lição de matemática' })[0]!,
    );
    await user.type(dialog().getByRole('textbox'), 'Não estava pronta');
    await user.click(dialog().getByRole('button', { name: 'Estornar' }));
    expect(await screen.findByText('Aprovação estornada.')).toBeTruthy();
    expect(screen.getByText(/Estornado por Ana .*Não estava pronta/)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Loja e evolução' }));
    await user.click(await screen.findByRole('radio', { name: 'Marina' }));
    const ledger = await screen.findByRole('region', { name: 'Lançamentos de Marina' });
    expect(within(ledger).getByText('-20')).toBeTruthy();
  });
});

describe('Alertas, loja e evolução', () => {
  it('shows help requests and resolves a pending redemption once', async () => {
    const user = await start('Alertas');
    expect(await screen.findByText(/Marina pediu ajuda em “Preparar a mochila”/)).toBeTruthy();
    await user.click(
      await screen.findByRole('button', { name: 'Aprovar troca Noite de cinema em casa' }),
    );
    expect(await screen.findByText('Troca aprovada: Noite de cinema em casa.')).toBeTruthy();
    expect(screen.getByText('Nenhuma troca esperando você.')).toBeTruthy();
  });

  it('creates, edits and deletes a reward and shows skills per child', async () => {
    const user = await start('Loja e evolução');
    await user.click(await screen.findByRole('button', { name: 'Nova recompensa' }));
    await user.type(dialog().getByRole('textbox', { name: 'Título' }), 'Acampar na sala');
    await user.click(dialog().getByRole('button', { name: 'Salvar recompensa' }));
    await user.click(await screen.findByRole('button', { name: 'Editar Acampar na sala' }));
    const cost = dialog().getByRole('spinbutton', { name: 'Custo em pontos' });
    await user.clear(cost);
    await user.type(cost, '75');
    await user.click(dialog().getByRole('button', { name: 'Salvar recompensa' }));
    expect(await screen.findByText('75 pontos')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Excluir Acampar na sala' }));
    await user.click(dialog().getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText('Recompensa excluída.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Editar Acampar na sala' })).toBeNull();

    expect(screen.getAllByRole('meter')).toHaveLength(4);
  });
});
