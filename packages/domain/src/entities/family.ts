export type MemberRole = 'GUARDIAN' | 'CHILD';

export type InviteStatus = 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';

export interface Family {
  id: string;
  name: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface FamilyMember {
  uid: string;
  familyId: string;
  role: MemberRole;
  displayName: string;
  email?: string;
  childId?: string;
  inviteId?: string;
  joinedAt: string;
}

export interface FamilyInvite {
  id: string;
  familyId: string;
  code: string;
  createdBy: string;
  status: InviteStatus;
  acceptedBy?: string;
  acceptedAt?: string;
  expiresAt: string;
  createdAt: string;
}
