import {
  type AccessibilityPreferences,
  type ChildProfile,
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  EntityNotFoundError,
  type Family,
  type FamilyInvite,
  type FamilyMember,
  type TransactionRunner,
  ValidationError,
} from '@parenting-tools/domain';
import { requireFamilyMember } from '../helpers/authorization.js';

export interface CreateFamilyInput {
  familyId: string;
  familyName: string;
  ownerUid: string;
  ownerName: string;
  ownerEmail: string;
  nowIso: string;
}

export async function createFamily(
  tx: TransactionRunner,
  input: CreateFamilyInput,
): Promise<{ family: Family; member: FamilyMember }> {
  if (!input.familyName.trim()) {
    throw new ValidationError('Family name is required.');
  }

  const family: Family = {
    id: input.familyId,
    name: input.familyName.trim(),
    createdBy: input.ownerUid,
    createdAt: input.nowIso,
    updatedAt: input.nowIso,
  };

  const member: FamilyMember = {
    uid: input.ownerUid,
    familyId: input.familyId,
    role: 'GUARDIAN',
    displayName: input.ownerName.trim(),
    email: input.ownerEmail.trim().toLowerCase(),
    joinedAt: input.nowIso,
  };

  await tx.runInTransaction(async (repos) => {
    await repos.families.createFamily(family, member);
    await repos.auditLogs.append({
      id: `audit_family_${family.id}_${input.nowIso}`,
      familyId: family.id,
      actorUid: input.ownerUid,
      actorRole: 'GUARDIAN',
      action: 'FAMILY_CREATED',
      targetType: 'FAMILY',
      targetId: family.id,
      createdAt: input.nowIso,
    });
  });

  return { family, member };
}

export interface InviteGuardianInput {
  familyId: string;
  actorUid: string;
  inviteId: string;
  code: string;
  expiresAt: string;
  nowIso: string;
}

export async function inviteGuardian(
  tx: TransactionRunner,
  input: InviteGuardianInput,
): Promise<FamilyInvite> {
  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, input.familyId, input.actorUid, ['GUARDIAN']);

    const invite: FamilyInvite = {
      id: input.inviteId,
      familyId: input.familyId,
      code: input.code.trim().toUpperCase(),
      createdBy: input.actorUid,
      status: 'PENDING',
      expiresAt: input.expiresAt,
      createdAt: input.nowIso,
    };

    await repos.families.createInvite(invite);
    await repos.auditLogs.append({
      id: `audit_invite_${invite.id}`,
      familyId: input.familyId,
      actorUid: input.actorUid,
      actorRole: 'GUARDIAN',
      action: 'GUARDIAN_INVITED',
      targetType: 'INVITE',
      targetId: invite.id,
      createdAt: input.nowIso,
    });

    return invite;
  });
}

export interface AcceptGuardianInviteInput {
  familyId: string;
  code: string;
  uid: string;
  displayName: string;
  email: string;
  nowIso: string;
}

export async function acceptGuardianInvite(
  tx: TransactionRunner,
  input: AcceptGuardianInviteInput,
): Promise<FamilyMember> {
  return tx.runInTransaction(async (repos) => {
    const invite = await repos.families.getInviteByCode(
      input.familyId,
      input.code.trim().toUpperCase(),
    );
    if (!invite) {
      throw new EntityNotFoundError('FamilyInvite', input.code);
    }
    if (invite.status !== 'PENDING') {
      throw new ValidationError(`Invite is already ${invite.status}.`);
    }
    if (invite.expiresAt < input.nowIso) {
      throw new ValidationError('Invite has expired.');
    }

    const updatedInvite: FamilyInvite = {
      ...invite,
      status: 'ACCEPTED',
      acceptedBy: input.uid,
      acceptedAt: input.nowIso,
    };

    const newGuardian: FamilyMember = {
      uid: input.uid,
      familyId: input.familyId,
      role: 'GUARDIAN',
      displayName: input.displayName.trim(),
      email: input.email.trim().toLowerCase(),
      inviteId: invite.id,
      joinedAt: input.nowIso,
    };

    await repos.families.updateInvite(updatedInvite);
    await repos.families.upsertMember(newGuardian);
    await repos.auditLogs.append({
      id: `audit_accept_${invite.id}`,
      familyId: input.familyId,
      actorUid: input.uid,
      actorRole: 'GUARDIAN',
      action: 'GUARDIAN_INVITE_ACCEPTED',
      targetType: 'MEMBER',
      targetId: input.uid,
      createdAt: input.nowIso,
    });

    return newGuardian;
  });
}

export interface UpsertChildProfileInput {
  familyId: string;
  actorUid: string;
  childId: string;
  authUid?: string;
  name: string;
  age: number;
  avatarIcon: string;
  pinHash: string;
  accessibilityPrefs?: Partial<AccessibilityPreferences>;
  nowIso: string;
}

export async function upsertChildProfile(
  tx: TransactionRunner,
  input: UpsertChildProfileInput,
): Promise<ChildProfile> {
  if (input.age < 4 || input.age > 18) {
    throw new ValidationError('Child age must be between 4 and 18.');
  }
  if (!input.name.trim()) {
    throw new ValidationError('Child name is required.');
  }

  return tx.runInTransaction(async (repos) => {
    await requireFamilyMember(repos, input.familyId, input.actorUid, ['GUARDIAN']);
    const existing = await repos.families.getChild(input.familyId, input.childId);

    const child: ChildProfile = {
      id: input.childId,
      familyId: input.familyId,
      ...(input.authUid ? { authUid: input.authUid } : {}),
      name: input.name.trim(),
      age: input.age,
      avatarIcon: input.avatarIcon,
      pinHash: input.pinHash,
      accessibilityPrefs: {
        ...(existing?.accessibilityPrefs ?? DEFAULT_ACCESSIBILITY_PREFERENCES),
        ...(input.accessibilityPrefs ?? {}),
      },
      createdAt: existing?.createdAt ?? input.nowIso,
      updatedAt: input.nowIso,
    };

    await repos.families.upsertChild(child);

    if (input.authUid) {
      await repos.families.upsertMember({
        uid: input.authUid,
        familyId: input.familyId,
        role: 'CHILD',
        displayName: child.name,
        childId: child.id,
        joinedAt: existing?.createdAt ?? input.nowIso,
      });
    }

    return child;
  });
}

export interface UpdateAccessibilityPrefsInput {
  familyId: string;
  actorUid: string;
  childId: string;
  prefs: Partial<AccessibilityPreferences>;
  nowIso: string;
}

export async function updateChildAccessibilityPrefs(
  tx: TransactionRunner,
  input: UpdateAccessibilityPrefsInput,
): Promise<AccessibilityPreferences> {
  return tx.runInTransaction(async (repos) => {
    const member = await requireFamilyMember(repos, input.familyId, input.actorUid);
    if (member.role === 'CHILD' && member.childId !== input.childId) {
      throw new ValidationError('A child profile can only update its own preferences.');
    }

    const child = await repos.families.getChild(input.familyId, input.childId);
    if (!child) {
      throw new EntityNotFoundError('ChildProfile', input.childId);
    }

    const merged: AccessibilityPreferences = {
      ...child.accessibilityPrefs,
      ...input.prefs,
    };

    await repos.families.updateChildAccessibilityPrefs(
      input.familyId,
      input.childId,
      merged,
      input.nowIso,
    );

    return merged;
  });
}
