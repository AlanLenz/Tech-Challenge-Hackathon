'use client';

import { useState, type FormEvent } from 'react';
import { acceptGuardianInvite, createFamily } from '@parenting-tools/application';
import type { InMemoryStore } from '@parenting-tools/domain';
import {
  resolveInviteAcrossFamilies,
  type AuthAccount,
  type InMemoryAuthDirectory,
} from '@/auth/in-memory-auth';
import { AutonominhosLogo } from './AutonominhosLogo';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { ChoiceGroup } from './ui/ChoiceControls';
import { FeedbackMessage, type Feedback } from './ui/FeedbackMessage';
import { TextField } from './ui/TextField';

function slugifyFamilyId(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `fam-${base || 'nova'}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AuthScreen({
  store,
  authDirectory,
  account,
  onAuthenticated,
  onSignOut,
}: {
  store: InMemoryStore;
  authDirectory: InMemoryAuthDirectory;
  account: AuthAccount | null;
  onAuthenticated: (nextAccount: AuthAccount) => void;
  onSignOut: () => void;
}) {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [onboardingMode, setOnboardingMode] = useState<'create' | 'invite'>('create');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [inviteInput, setInviteInput] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);

  const handleAuthSubmit = (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    try {
      const next =
        authMode === 'login'
          ? authDirectory.signIn(email, password)
          : authDirectory.signUp({ displayName, email, password });
      onAuthenticated(next);
    } catch (error) {
      setFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Não foi possível entrar agora.',
      });
    }
  };

  const handleCreateFamily = async (event: FormEvent) => {
    event.preventDefault();
    if (!account) return;
    setFeedback(null);
    if (!familyName.trim()) {
      setFeedback({ tone: 'error', message: 'Informe o nome da família.' });
      return;
    }

    setBusy(true);
    try {
      const familyId = slugifyFamilyId(familyName);
      await createFamily(store, {
        familyId,
        familyName: familyName.trim(),
        ownerUid: account.uid,
        ownerName: account.displayName,
        ownerEmail: account.email,
        nowIso: new Date().toISOString(),
      });
      const updated = authDirectory.setAccountFamily(account.email, familyId);
      onAuthenticated(updated);
    } catch (error) {
      setFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Não foi possível criar a família.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptInvite = async (event: FormEvent) => {
    event.preventDefault();
    if (!account) return;
    setFeedback(null);
    setBusy(true);
    try {
      const resolved = await resolveInviteAcrossFamilies(
        store,
        inviteInput,
        authDirectory.listKnownFamilyIds(),
      );
      await acceptGuardianInvite(store, {
        familyId: resolved.familyId,
        code: resolved.code,
        uid: account.uid,
        displayName: account.displayName,
        email: account.email,
        nowIso: new Date().toISOString(),
      });
      const updated = authDirectory.setAccountFamily(account.email, resolved.familyId);
      onAuthenticated(updated);
    } catch (error) {
      setFeedback({
        tone: 'error',
        message:
          error instanceof Error
            ? `Convite inválido ou expirado: ${error.message}`
            : 'Não foi possível aceitar o convite.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center gap-6 px-6 py-10">
      <div className="flex flex-col items-center gap-2 text-center">
        <AutonominhosLogo />
        <p className="text-ink-muted">
          Área dos responsáveis — acesse sua família ou crie uma conta para começar.
        </p>
      </div>

      <FeedbackMessage feedback={feedback} />

      {!account ? (
        <Card title={authMode === 'login' ? 'Entrar' : 'Criar conta de responsável'}>
          <ChoiceGroup
            legend="Acesso"
            legendStyle="label"
            value={authMode}
            options={[
              { value: 'login', label: 'Entrar' },
              { value: 'signup', label: 'Criar conta' },
            ]}
            onChange={(value) => {
              setAuthMode(value);
              setFeedback(null);
            }}
          />

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'signup' ? (
              <TextField
                label="Nome completo"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                autoComplete="name"
                required
              />
            ) : null}
            <TextField
              label="E-mail"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              hint={authMode === 'login' ? 'Demo: ana@silva.dev / Demo1234!' : undefined}
              required
            />
            <TextField
              label="Senha"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
              hint={authMode === 'signup' ? 'Mínimo de 6 caracteres.' : undefined}
              required
            />
            <div className="flex flex-wrap gap-3 pt-1">
              <Button type="submit" variant="primary" icon="login" className="w-full">
                {authMode === 'login' ? 'Entrar' : 'Criar conta'}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Card
          title={`Olá, ${account.displayName}!`}
          action={
            <Button icon="logout" onClick={onSignOut}>
              Trocar conta
            </Button>
          }
        >
          <p className="text-ink-muted">
            Escolha se deseja criar uma nova família ou entrar com o convite de outro responsável.
          </p>

          <ChoiceGroup
            legend="Primeiro passo"
            legendStyle="label"
            value={onboardingMode}
            options={[
              { value: 'create', label: 'Criar nova família' },
              { value: 'invite', label: 'Aceitar convite' },
            ]}
            onChange={(value) => {
              setOnboardingMode(value);
              setFeedback(null);
            }}
          />

          {onboardingMode === 'create' ? (
            <form onSubmit={(event) => void handleCreateFamily(event)} className="space-y-4">
              <TextField
                label="Nome da família"
                value={familyName}
                onChange={(event) => setFamilyName(event.target.value)}
                placeholder="Ex.: Família Oliveira"
                required
              />
              <Button
                type="submit"
                variant="primary"
                icon="family"
                disabled={busy}
                className="w-full"
              >
                Criar família
              </Button>
            </form>
          ) : (
            <form onSubmit={(event) => void handleAcceptInvite(event)} className="space-y-4">
              <TextField
                label="Código ou link de convite"
                value={inviteInput}
                onChange={(event) => setInviteInput(event.target.value)}
                placeholder="Ex.: SILVA2026 ou link recebido"
                required
              />
              <Button
                type="submit"
                variant="primary"
                icon="user-plus"
                disabled={busy}
                className="w-full"
              >
                Entrar na família
              </Button>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}
