'use client';

import { useState, type FormEvent } from 'react';
import {
  inviteGuardian,
  materializeDailyTasks,
  upsertChildProfile,
  upsertTaskTemplate,
} from '@parenting-tools/application';
import { FONT_SCALES } from '@parenting-tools/design-tokens';
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  type AccessibilityPreferences,
  type ChildProfile,
  type FamilyInvite,
  type FamilyMember,
  type InMemoryStore,
} from '@parenting-tools/domain';
import { toLocalDate } from '@/demo/demo-family';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { ChoiceGroup, Switch } from './ui/ChoiceControls';
import { Modal } from './ui/Dialog';
import { FeedbackMessage, type Feedback } from './ui/FeedbackMessage';
import { Icon } from './ui/Icon';
import { TextField } from './ui/TextField';

const AVATAR_OPTIONS = [
  { value: 'sprout', label: 'Broto' },
  { value: 'star', label: 'Estrela' },
  { value: 'book', label: 'Livro' },
  { value: 'backpack', label: 'Mochila' },
  { value: 'smile', label: 'Sorriso' },
] as const;

function slugifyChildId(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return base || `filho-${Math.random().toString(36).slice(2, 6)}`;
}

function generateInviteCode(familyName: string): string {
  const prefix = familyName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 5);
  const suffix = Math.random()
    .toString(36)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
  return `${prefix || 'FAM'}${suffix.padEnd(4, '9')}`;
}

export function FamilyManagementView({
  store,
  familyId,
  familyName,
  actorUid,
  members,
  childrenProfiles,
  invites,
  onFamilyUpdated,
}: {
  store: InMemoryStore;
  familyId: string;
  familyName: string;
  actorUid: string;
  members: readonly FamilyMember[];
  childrenProfiles: readonly ChildProfile[];
  invites: readonly FamilyInvite[];
  onFamilyUpdated: () => Promise<void>;
}) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingChildId, setEditingChildId] = useState<string | null>(null);
  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState('7');
  const [avatarIcon, setAvatarIcon] = useState('sprout');
  const [pin, setPin] = useState('1234');
  const [prefs, setPrefs] = useState<AccessibilityPreferences>(DEFAULT_ACCESSIBILITY_PREFERENCES);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const guardians = members.filter((member) => member.role === 'GUARDIAN');

  const openCreateChild = () => {
    setEditingChildId(null);
    setChildName('');
    setChildAge('7');
    setAvatarIcon('sprout');
    setPin('1234');
    setPrefs({ ...DEFAULT_ACCESSIBILITY_PREFERENCES });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditChild = (child: ChildProfile) => {
    setEditingChildId(child.id);
    setChildName(child.name);
    setChildAge(String(child.age));
    setAvatarIcon(child.avatarIcon);
    setPin(child.pinHash);
    setPrefs({ ...child.accessibilityPrefs });
    setFormError(null);
    setModalOpen(true);
  };

  const handleGenerateInvite = async () => {
    setFeedback(null);
    setBusy(true);
    try {
      const now = new Date();
      const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const code = generateInviteCode(familyName);
      await inviteGuardian(store, {
        familyId,
        actorUid,
        inviteId: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        code,
        expiresAt: expires.toISOString(),
        nowIso: now.toISOString(),
      });
      await onFamilyUpdated();
      setFeedback({
        tone: 'success',
        message: `Convite criado! Código: ${code}`,
      });
    } catch (error) {
      setFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Não foi possível gerar o convite.',
      });
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setFeedback({ tone: 'success', message: `${label} copiado: ${text}` });
    } catch {
      setFeedback({ tone: 'info', message: `Copie manualmente: ${text}` });
    }
  };

  const handleSaveChild = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const parsedAge = Number(childAge);
    if (!childName.trim()) {
      setFormError('Informe o nome da criança.');
      return;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 4 || parsedAge > 18) {
      setFormError('A idade precisa ser um número inteiro entre 4 e 18 anos.');
      return;
    }
    if (!/^\d{4,6}$/.test(pin.trim())) {
      setFormError('O PIN precisa ter de 4 a 6 números.');
      return;
    }

    setBusy(true);
    try {
      const childId = editingChildId ?? slugifyChildId(childName);
      await upsertChildProfile(store, {
        familyId,
        actorUid,
        childId,
        authUid: `${childId}-uid`,
        name: childName.trim(),
        age: parsedAge,
        avatarIcon,
        pinHash: pin.trim(),
        accessibilityPrefs: prefs,
        nowIso: new Date().toISOString(),
      });
      await onFamilyUpdated();
      setModalOpen(false);
      setFeedback({
        tone: 'success',
        message: `Perfil de ${childName.trim()} salvo com suas preferências!`,
      });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível salvar o perfil.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedSampleTask = async (child: ChildProfile) => {
    setBusy(true);
    setFeedback(null);
    try {
      const now = new Date();
      const nowIso = now.toISOString();
      const today = toLocalDate(now);
      await upsertTaskTemplate(store, actorUid, {
        id: `tpl-exemplo-${child.id}`,
        familyId,
        childId: child.id,
        title: `Organizar mochila de ${child.name.split(' ')[0]}`,
        icon: 'backpack',
        skillCategory: 'ORGANIZATION',
        steps: [{ id: 's1', title: 'Guardar cadernos', order: 0 }],
        recurrence: { frequency: 'DAILY', startDate: today },
        period: 'NIGHT',
        confirmationLevel: 'GUARDIAN_REQUIRED',
        points: 15,
        choiceMode: 'NONE',
        active: true,
        createdBy: actorUid,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      await materializeDailyTasks(store, { familyId, childId: child.id, dateStr: today, nowIso });
      setFeedback({
        tone: 'success',
        message: `Tarefa de exemplo criada para ${child.name}.`,
      });
    } catch (error) {
      setFeedback({
        tone: 'error',
        message:
          error instanceof Error ? error.message : 'Não foi possível criar a tarefa de exemplo.',
      });
    } finally {
      setBusy(false);
    }
  };

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://autonominhos.app';

  return (
    <div className="space-y-6">
      <div className="space-y-0.5">
        <h1 className="font-display text-[2rem] font-extrabold leading-10 text-ink">
          Família e filhos
        </h1>
        <p className="text-ink-muted">
          {familyName} · gerencie responsáveis, convites e preferências de acessibilidade por filho.
        </p>
      </div>

      <FeedbackMessage feedback={feedback} />

      <Card
        title="Responsáveis e convite"
        action={
          <Button
            variant="primary"
            icon="user-plus"
            disabled={busy}
            onClick={() => void handleGenerateInvite()}
          >
            Gerar convite para 2º responsável
          </Button>
        }
      >
        <ul className="space-y-2">
          {guardians.map((guardian) => (
            <li
              key={guardian.uid}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width)] border-border p-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
                  <Icon name="family" className="h-[1.25em] w-[1.25em]" />
                </span>
                <div>
                  <p className="font-semibold text-ink">{guardian.displayName}</p>
                  <p className="text-sm text-ink-muted">
                    {guardian.email ?? 'Responsável'} · mesmas permissões de aprovação
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {invites.length > 0 ? (
          <div className="space-y-3 pt-2">
            <h3 className="font-semibold text-ink-muted">Convites</h3>
            <ul className="space-y-2">
              {invites.map((invite) => {
                const link = `${origin}/?family=${encodeURIComponent(familyId)}&invite=${encodeURIComponent(invite.code)}`;
                return (
                  <li
                    key={invite.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border-[length:var(--border-width)] border-border bg-surface-muted p-4"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-ink">
                        Código: <span data-testid="invite-code">{invite.code}</span>
                      </p>
                      <p className="text-sm text-ink-muted">
                        Status: {invite.status === 'PENDING' ? 'Aguardando aceite' : 'Aceito'}
                        {invite.status === 'PENDING' ? ` · Token: ${familyId}:${invite.code}` : ''}
                      </p>
                    </div>
                    {invite.status === 'PENDING' ? (
                      <div className="flex flex-wrap gap-2">
                        <Button icon="copy" onClick={() => void copyText(invite.code, 'Código')}>
                          Copiar código
                        </Button>
                        <Button icon="copy" onClick={() => void copyText(link, 'Link')}>
                          Copiar link
                        </Button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </Card>

      <Card
        title="Filhos e preferências de acessibilidade"
        action={
          <Button variant="accent" icon="plus" onClick={openCreateChild}>
            Cadastrar filho
          </Button>
        }
      >
        {childrenProfiles.length === 0 ? (
          <p className="text-ink-muted">
            Nenhum filho cadastrado ainda. Clique em “Cadastrar filho” para configurar o primeiro
            perfil.
          </p>
        ) : (
          <ul className="space-y-3">
            {childrenProfiles.map((child) => (
              <li
                key={child.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-md border-[length:var(--border-width)] border-border p-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-semibold text-ink">
                    {child.name} · {child.age} anos
                  </p>
                  <p className="text-sm text-ink-muted">
                    PIN ativo ·{' '}
                    {child.accessibilityPrefs.simpleMode ? 'Modo Simples' : 'Modo Padrão'} ·{' '}
                    {Math.round(child.accessibilityPrefs.fontScale * 100)}% ·{' '}
                    {child.accessibilityPrefs.dyslexiaFont ? 'Lexend' : 'Atkinson'}
                    {child.accessibilityPrefs.highContrast ? ' · Alto contraste' : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    icon="plus"
                    disabled={busy}
                    onClick={() => void handleSeedSampleTask(child)}
                  >
                    Criar tarefa exemplo
                  </Button>
                  <Button icon="pencil" onClick={() => openEditChild(child)}>
                    Editar {child.name}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingChildId ? `Editar perfil de ${childName}` : 'Cadastrar filho'}
        description="Configure idade, PIN de acesso e as 5 preferências de acessibilidade desta criança."
      >
        <form onSubmit={(event) => void handleSaveChild(event)} className="space-y-4">
          {formError ? <FeedbackMessage feedback={{ tone: 'error', message: formError }} /> : null}

          <TextField
            label="Nome da criança"
            value={childName}
            onChange={(event) => setChildName(event.target.value)}
            required
          />
          <TextField
            label="Idade (4 a 18 anos)"
            type="number"
            min={4}
            max={18}
            value={childAge}
            onChange={(event) => setChildAge(event.target.value)}
            required
          />
          <ChoiceGroup
            legend="Avatar"
            legendStyle="label"
            value={avatarIcon}
            options={AVATAR_OPTIONS.map((item) => ({ value: item.value, label: item.label }))}
            onChange={setAvatarIcon}
          />
          <TextField
            label="PIN de acesso (4 a 6 números)"
            inputMode="numeric"
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            hint="Usado para proteger a troca de perfil no celular."
            required
          />

          <ChoiceGroup
            legend="Leitura"
            legendStyle="label"
            value={prefs.fontScale}
            options={FONT_SCALES.map((scale) => ({
              value: scale,
              label: `${Math.round(scale * 100)}%`,
            }))}
            onChange={(value) => setPrefs((prev) => ({ ...prev, fontScale: value }))}
          />
          <ChoiceGroup
            legend="Contraste"
            legendStyle="label"
            value={prefs.highContrast}
            options={[
              { value: false, label: 'Contraste padrão' },
              { value: true, label: 'Alto contraste' },
            ]}
            onChange={(value) => setPrefs((prev) => ({ ...prev, highContrast: value }))}
          />
          <ChoiceGroup
            legend="Tema"
            legendStyle="label"
            value={prefs.theme}
            options={[
              { value: 'light', label: 'Claro' },
              { value: 'dark', label: 'Escuro' },
            ]}
            onChange={(value) => setPrefs((prev) => ({ ...prev, theme: value }))}
          />
          <ChoiceGroup
            legend="Fonte"
            legendStyle="label"
            value={prefs.dyslexiaFont}
            options={[
              { value: false, label: 'Padrão' },
              { value: true, label: 'Facilitada' },
            ]}
            onChange={(value) => setPrefs((prev) => ({ ...prev, dyslexiaFont: value }))}
          />
          <ChoiceGroup
            legend="Complexidade"
            legendStyle="label"
            value={prefs.simpleMode}
            options={[
              { value: true, label: 'Simples' },
              { value: false, label: 'Padrão' },
            ]}
            onChange={(value) => setPrefs((prev) => ({ ...prev, simpleMode: value }))}
          />
          <Switch
            label="Movimento reduzido"
            checked={prefs.reducedMotion}
            onChange={(value) => setPrefs((prev) => ({ ...prev, reducedMotion: value }))}
          />
          <Switch
            label="Sons"
            checked={prefs.soundEnabled}
            onChange={(value) => setPrefs((prev) => ({ ...prev, soundEnabled: value }))}
          />

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="primary" icon="check" disabled={busy}>
              Salvar perfil
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
