import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppShell } from '@/components/AppShell';

async function openSection(name: string) {
  const user = userEvent.setup();
  render(<AppShell />);
  await user.click(await screen.findByRole('button', { name }));
  return user;
}

async function viewAs(user: ReturnType<typeof userEvent.setup>, profile: string) {
  await user.selectOptions(screen.getByRole('combobox', { name: /Ver como/ }), profile);
}

describe('Tarefas e rotina', () => {
  it('creates a task with steps, shows it to the child, edits and deletes it', async () => {
    const user = await openSection('Tarefas e rotina');
    await user.click(await screen.findByRole('button', { name: 'Nova tarefa' }));
    let dialog = within(screen.getByRole('dialog'));

    await user.click(dialog.getByRole('button', { name: 'Salvar tarefa' }));
    expect(dialog.getByText('Informe o título da tarefa.')).toBeTruthy();

    await user.selectOptions(dialog.getByRole('combobox', { name: 'Para quem' }), 'marina');
    await user.type(dialog.getByRole('textbox', { name: 'Título' }), 'Regar as plantas');
    await user.click(dialog.getByRole('button', { name: 'Adicionar etapa' }));
    await user.type(dialog.getByRole('textbox', { name: 'Etapa 1' }), 'Encher o regador');
    await user.click(dialog.getByRole('button', { name: 'Salvar tarefa' }));

    expect(await screen.findByText('Tarefa salva!')).toBeTruthy();
    expect(screen.getByText(/Todos os dias · Manhã · 10 pontos .* 1 etapa/)).toBeTruthy();

    await viewAs(user, 'marina');
    expect((await screen.findAllByText('Regar as plantas')).length).toBeGreaterThan(0);
    await viewAs(user, 'ana');

    await user.click(await screen.findByRole('button', { name: 'Editar Regar as plantas' }));
    dialog = within(screen.getByRole('dialog'));
    const title = dialog.getByRole('textbox', { name: 'Título' });
    await user.clear(title);
    await user.type(title, 'Regar o jardim');
    await user.click(dialog.getByRole('button', { name: 'Salvar tarefa' }));
    expect(await screen.findByRole('button', { name: 'Editar Regar o jardim' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Excluir Regar o jardim' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText(/Tarefa excluída/)).toBeTruthy();
    expect(screen.queryByText('Regar o jardim')).toBeNull();
  });

  it('creates a 1-of-3 block and lets the child start only one option', async () => {
    const user = await openSection('Tarefas e rotina');
    await user.click(await screen.findByRole('button', { name: 'Nova tarefa' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.selectOptions(dialog.getByRole('combobox', { name: 'Para quem' }), 'marina');
    await user.click(dialog.getByRole('radio', { name: 'Escolhe 1 de 3' }));
    const titles = dialog.getAllByRole('textbox', { name: 'Título' });
    for (const [index, name] of ['Ler', 'Desenhar', 'Montar'].entries()) {
      await user.type(titles[index]!, name);
    }
    await user.click(dialog.getByRole('button', { name: 'Salvar tarefa' }));
    expect(
      await screen.findByRole('button', { name: 'Editar Ler · Desenhar · Montar' }),
    ).toBeTruthy();

    await viewAs(user, 'marina');
    await user.click(await screen.findByRole('button', { name: 'Fazer agora Ler' }));
    await user.click(screen.getByRole('button', { name: 'Começar' }));
    expect(await screen.findAllByText('Não escolhida')).toHaveLength(2);
  });
});

describe('Agenda escolar', () => {
  it('creates, edits and deletes a commitment, visible on the child timeline', async () => {
    const user = await openSection('Agenda escolar');
    await user.click(await screen.findByRole('button', { name: 'Novo compromisso' }));
    let dialog = within(screen.getByRole('dialog'));
    await user.selectOptions(dialog.getByRole('combobox', { name: 'Para quem' }), 'marina');
    await user.type(dialog.getByRole('textbox', { name: 'Título' }), 'Prova de história');
    await user.type(dialog.getByRole('textbox', { name: 'Matéria (opcional)' }), 'História');
    await user.click(dialog.getByRole('button', { name: 'Salvar na agenda' }));
    expect(await screen.findByText('Agenda atualizada!')).toBeTruthy();

    await viewAs(user, 'marina');
    expect(await screen.findByText('Hoje na escola')).toBeTruthy();
    expect(screen.getByText('Prova de história')).toBeTruthy();
    await viewAs(user, 'ana');

    await user.click(await screen.findByRole('button', { name: 'Editar Prova de história' }));
    dialog = within(screen.getByRole('dialog'));
    const title = dialog.getByRole('textbox', { name: 'Título' });
    await user.clear(title);
    await user.type(title, 'Prova de geografia');
    await user.click(dialog.getByRole('button', { name: 'Salvar na agenda' }));
    expect(await screen.findByRole('button', { name: 'Editar Prova de geografia' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Excluir Prova de geografia' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText('Excluído da agenda.')).toBeTruthy();
    expect(screen.queryByText('Prova de geografia')).toBeNull();
  });
});
