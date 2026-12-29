import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppShell } from '@/components/AppShell';

const root = document.documentElement;

describe('Web Auth, Family Management, Invites & Children (Card #10)', () => {
  it('completes full Family journey: Guardian 1 sign up -> create family -> 2 children -> invite -> Guardian 2 accept -> approve task', async () => {
    const user = userEvent.setup();
    render(<AppShell startLoggedOut />);

    // Wait for store initialization
    await screen.findByRole('heading', { name: 'Entrar' });

    // 1. Invalid login shows calm error feedback
    await user.type(screen.getByLabelText('E-mail'), 'errado@teste.dev');
    await user.type(screen.getByLabelText('Senha'), '123456');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    await screen.findByText('E-mail ou senha incorretos.');

    // 2. Sign up Guardian 1
    await user.click(screen.getByRole('radio', { name: 'Criar conta' }));
    await user.type(screen.getByLabelText('Nome completo'), 'Carla Oliveira');
    await user.clear(screen.getByLabelText('E-mail'));
    await user.type(screen.getByLabelText('E-mail'), 'carla@oliveira.dev');
    await user.clear(screen.getByLabelText('Senha'));
    await user.type(screen.getByLabelText('Senha'), 'Senha123!');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    // Create new family
    await screen.findByRole('heading', { name: /Olá, Carla Oliveira!/ });
    await user.type(screen.getByLabelText('Nome da família'), 'Família Oliveira');
    await user.click(screen.getByRole('button', { name: 'Criar família' }));
    await screen.findByRole('heading', { name: 'Painel da família' });

    // 3. Navigate to Family & Children and register 2 distinct children
    await user.click(screen.getByRole('button', { name: 'Família e filhos' }));
    await screen.findByRole('heading', { name: 'Família e filhos' });

    // Child 1: Pedro, 7 anos, Simple Mode, 130%, Dyslexia font
    await user.click(screen.getByRole('button', { name: 'Cadastrar filho' }));
    const pedroDialog = screen.getByRole('dialog', { name: 'Cadastrar filho' });
    await user.type(within(pedroDialog).getByLabelText('Nome da criança'), 'Pedro Oliveira');
    await user.clear(within(pedroDialog).getByLabelText('Idade (4 a 18 anos)'));
    await user.type(within(pedroDialog).getByLabelText('Idade (4 a 18 anos)'), '7');
    await user.clear(within(pedroDialog).getByLabelText(/PIN de acesso/));
    await user.type(within(pedroDialog).getByLabelText(/PIN de acesso/), '1234');
    await user.click(within(pedroDialog).getByRole('radio', { name: '130%' }));
    await user.click(within(pedroDialog).getByRole('radio', { name: 'Facilitada' }));
    await user.click(within(pedroDialog).getByRole('radio', { name: 'Simples' }));
    await user.click(within(pedroDialog).getByRole('button', { name: 'Salvar perfil' }));
    await screen.findByText(/Pedro Oliveira · 7 anos/);

    // Child 2: Julia, 13 anos, Standard Mode, High Contrast
    await user.click(screen.getByRole('button', { name: 'Cadastrar filho' }));
    const juliaDialog = screen.getByRole('dialog', { name: 'Cadastrar filho' });
    await user.type(within(juliaDialog).getByLabelText('Nome da criança'), 'Julia Oliveira');
    await user.clear(within(juliaDialog).getByLabelText('Idade (4 a 18 anos)'));
    await user.type(within(juliaDialog).getByLabelText('Idade (4 a 18 anos)'), '13');
    await user.clear(within(juliaDialog).getByLabelText(/PIN de acesso/));
    await user.type(within(juliaDialog).getByLabelText(/PIN de acesso/), '5678');
    await user.click(within(juliaDialog).getByRole('radio', { name: 'Alto contraste' }));
    await user.click(within(juliaDialog).getByRole('button', { name: 'Salvar perfil' }));
    await screen.findByText(/Julia Oliveira · 13 anos/);

    // Create sample task for Pedro so child -> guardian approval can be exercised
    const pedroCard = screen.getByText(/Pedro Oliveira · 7 anos/).closest('li')!;
    await user.click(within(pedroCard).getByRole('button', { name: 'Criar tarefa exemplo' }));
    await screen.findByText('Tarefa de exemplo criada para Pedro Oliveira.');

    // Generate invite code for Guardian 2
    await user.click(screen.getByRole('button', { name: 'Gerar convite para 2º responsável' }));
    const codeEl = await screen.findByTestId('invite-code');
    const inviteCode = codeEl.textContent?.trim() ?? '';
    expect(inviteCode.length).toBeGreaterThanOrEqual(4);

    // Switch to Pedro to verify his accessibility preferences apply and submit task
    const select = screen.getByRole('combobox', { name: /Ver como/ });
    await user.selectOptions(select, 'pedro-oliveira');
    await waitFor(() => expect(root.style.fontSize).toBe('130%'));
    expect(root.dataset.mode).toBe('simple');
    expect(root.style.getPropertyValue('--font-body')).toContain('Lexend');

    await user.click(await screen.findByRole('button', { name: 'Começar' }));
    await user.click(await screen.findByRole('button', { name: 'Terminei!' }));
    await screen.findByText('Enviado! A Ana vai confirmar.');

    // 4. Sign out and sign up Guardian 2 (Diego Oliveira) to accept invite
    await user.click(screen.getByRole('button', { name: 'Sair da conta' }));
    await screen.findByRole('heading', { name: 'Entrar' });

    await user.click(screen.getByRole('radio', { name: 'Criar conta' }));
    await user.type(screen.getByLabelText('Nome completo'), 'Diego Oliveira');
    await user.type(screen.getByLabelText('E-mail'), 'diego@oliveira.dev');
    await user.type(screen.getByLabelText('Senha'), 'Senha456!');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    await screen.findByRole('heading', { name: /Olá, Diego Oliveira!/ });
    await user.click(screen.getByRole('radio', { name: 'Aceitar convite' }));
    await user.type(screen.getByLabelText('Código ou link de convite'), inviteCode);
    await user.click(screen.getByRole('button', { name: 'Entrar na família' }));

    // 5. Diego accesses dashboard, sees Pedro and Julia, approves task, and history records Diego's name
    await screen.findByRole('heading', { name: 'Painel da família' });
    await screen.findByText(/você acompanha Pedro e Julia/);
    await user.click(screen.getByRole('button', { name: /Aprovar Organizar mochila de Pedro/ }));
    await screen.findByText(/Diego Oliveira aprovou “Organizar mochila de Pedro”/);
  }, 20000);
});
