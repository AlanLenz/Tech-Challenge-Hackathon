import { EntityNotFoundError, type InMemoryStore, ValidationError } from '@parenting-tools/domain';
import { DEMO_FAMILY_ID } from '@/demo/demo-family';

export interface AuthAccount {
  uid: string;
  email: string;
  password: string;
  displayName: string;
  familyId: string | null;
}

export class InMemoryAuthDirectory {
  private readonly accountsByEmail = new Map<string, AuthAccount>();
  private readonly knownFamilyIds = new Set<string>();
  private nextGuardianNumber = 1;

  constructor(seedDemo = true) {
    if (seedDemo) {
      this.accountsByEmail.set('ana@silva.dev', {
        uid: 'ana-uid',
        email: 'ana@silva.dev',
        password: 'Demo1234!',
        displayName: 'Ana Silva',
        familyId: DEMO_FAMILY_ID,
      });
      this.knownFamilyIds.add(DEMO_FAMILY_ID);
    }
  }

  public getDemoAccount(): AuthAccount | null {
    const ana = this.accountsByEmail.get('ana@silva.dev');
    return ana ? { ...ana } : null;
  }

  public signIn(rawEmail: string, password: string): AuthAccount {
    const email = rawEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new ValidationError('Informe um e-mail válido.');
    }
    const account = this.accountsByEmail.get(email);
    if (!account || account.password !== password) {
      throw new ValidationError('E-mail ou senha incorretos.');
    }
    return { ...account };
  }

  public signUp(params: { displayName: string; email: string; password: string }): AuthAccount {
    const displayName = params.displayName.trim();
    const email = params.email.trim().toLowerCase();

    if (!displayName) {
      throw new ValidationError('Informe seu nome completo.');
    }
    if (!email || !email.includes('@')) {
      throw new ValidationError('Informe um e-mail válido.');
    }
    if (params.password.length < 6) {
      throw new ValidationError('A senha precisa ter pelo menos 6 caracteres.');
    }
    if (this.accountsByEmail.has(email)) {
      throw new ValidationError('Já existe uma conta cadastrada com este e-mail.');
    }

    const account: AuthAccount = {
      uid: `guardian-${this.nextGuardianNumber}-uid`,
      email,
      password: params.password,
      displayName,
      familyId: null,
    };
    this.nextGuardianNumber += 1;
    this.accountsByEmail.set(email, account);
    return { ...account };
  }

  public setAccountFamily(email: string, familyId: string): AuthAccount {
    const key = email.trim().toLowerCase();
    const account = this.accountsByEmail.get(key);
    if (!account) {
      throw new EntityNotFoundError('AuthAccount', email);
    }
    const updated: AuthAccount = { ...account, familyId };
    this.accountsByEmail.set(key, updated);
    this.knownFamilyIds.add(familyId);
    return { ...updated };
  }

  public registerFamilyId(familyId: string): void {
    this.knownFamilyIds.add(familyId);
  }

  public listKnownFamilyIds(): string[] {
    return Array.from(this.knownFamilyIds);
  }
}

export function parseInviteInput(
  raw: string,
  fallbackFamilyId?: string,
): { familyId?: string; code: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new ValidationError('Informe o código ou link de convite.');
  }

  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      const familyParam = url.searchParams.get('family')?.trim();
      const inviteParam = url.searchParams.get('invite')?.trim();
      if (inviteParam && inviteParam.includes(':')) {
        const [fam, code] = inviteParam.split(':');
        if (fam && code) {
          return { familyId: fam.trim(), code: code.trim().toUpperCase() };
        }
      }
      if (inviteParam) {
        return {
          ...(familyParam
            ? { familyId: familyParam }
            : fallbackFamilyId
              ? { familyId: fallbackFamilyId }
              : {}),
          code: inviteParam.toUpperCase(),
        };
      }
    }
  } catch {
    // Not a URL; fall through to token parsing.
  }

  const colonIdx = trimmed.indexOf(':');
  if (colonIdx > 0) {
    const familyId = trimmed.slice(0, colonIdx).trim();
    const code = trimmed
      .slice(colonIdx + 1)
      .trim()
      .toUpperCase();
    if (familyId && code) {
      return { familyId, code };
    }
  }

  return {
    ...(fallbackFamilyId ? { familyId: fallbackFamilyId } : {}),
    code: trimmed.toUpperCase(),
  };
}

export async function resolveInviteAcrossFamilies(
  store: InMemoryStore,
  rawInput: string,
  knownFamilyIds: readonly string[],
): Promise<{ familyId: string; code: string }> {
  const parsed = parseInviteInput(rawInput);
  if (parsed.familyId) {
    const inv = await store.families.getInviteByCode(parsed.familyId, parsed.code);
    if (!inv) {
      throw new EntityNotFoundError('FamilyInvite', parsed.code);
    }
    return { familyId: parsed.familyId, code: parsed.code };
  }

  for (const familyId of knownFamilyIds) {
    const inv = await store.families.getInviteByCode(familyId, parsed.code);
    if (inv) {
      return { familyId, code: parsed.code };
    }
  }

  throw new EntityNotFoundError('FamilyInvite', parsed.code);
}
