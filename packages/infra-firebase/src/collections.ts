import {
  collection,
  doc,
  type CollectionReference,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore';
import type {
  Achievement,
  ChildProfile,
  Family,
  FamilyAlert,
  AuditLogEntry,
  FamilyInvite,
  FamilyMember,
  PointLedgerEntry,
  Redemption,
  Reward,
  SchoolEvent,
  SkillProgress,
  TaskInstance,
  TaskTemplate,
} from '@parenting-tools/domain';

export function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result as T;
}

export function familyDocRef(db: Firestore, familyId: string): DocumentReference<Family> {
  return doc(db, 'families', familyId) as DocumentReference<Family>;
}

export function membersCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<FamilyMember> {
  return collection(db, 'families', familyId, 'members') as CollectionReference<FamilyMember>;
}

export function invitesCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<FamilyInvite> {
  return collection(db, 'families', familyId, 'invites') as CollectionReference<FamilyInvite>;
}

export function childrenCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<ChildProfile> {
  return collection(db, 'families', familyId, 'children') as CollectionReference<ChildProfile>;
}

export function taskTemplatesCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<TaskTemplate> {
  return collection(db, 'families', familyId, 'taskTemplates') as CollectionReference<TaskTemplate>;
}

export function taskInstancesCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<TaskInstance> {
  return collection(db, 'families', familyId, 'taskInstances') as CollectionReference<TaskInstance>;
}

export function schoolEventsCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<SchoolEvent> {
  return collection(db, 'families', familyId, 'schoolEvents') as CollectionReference<SchoolEvent>;
}

export function skillsProgressCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<SkillProgress> {
  return collection(
    db,
    'families',
    familyId,
    'skillsProgress',
  ) as CollectionReference<SkillProgress>;
}

export function achievementsCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<Achievement & { childId: string }> {
  return collection(db, 'families', familyId, 'achievements') as CollectionReference<
    Achievement & { childId: string }
  >;
}

export function rewardsCollection(db: Firestore, familyId: string): CollectionReference<Reward> {
  return collection(db, 'families', familyId, 'rewards') as CollectionReference<Reward>;
}

export function pointLedgerCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<PointLedgerEntry> {
  return collection(
    db,
    'families',
    familyId,
    'pointLedger',
  ) as CollectionReference<PointLedgerEntry>;
}

export function redemptionsCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<Redemption> {
  return collection(db, 'families', familyId, 'redemptions') as CollectionReference<Redemption>;
}

export function alertsCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<FamilyAlert> {
  return collection(db, 'families', familyId, 'alerts') as CollectionReference<FamilyAlert>;
}

export function auditLogsCollection(
  db: Firestore,
  familyId: string,
): CollectionReference<AuditLogEntry> {
  return collection(db, 'families', familyId, 'auditLogs') as CollectionReference<AuditLogEntry>;
}
