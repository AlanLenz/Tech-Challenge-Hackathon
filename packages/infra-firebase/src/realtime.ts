import {
  onSnapshot,
  orderBy,
  query,
  where,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  FamilyAlert,
  PointLedgerEntry,
  Redemption,
  SkillProgress,
  TaskInstance,
} from '@parenting-tools/domain';
import {
  alertsCollection,
  pointLedgerCollection,
  redemptionsCollection,
  skillsProgressCollection,
  taskInstancesCollection,
} from './collections.js';

export function subscribeChildTasksForDate(
  db: Firestore,
  familyId: string,
  childId: string,
  scheduledDate: string,
  onChange: (tasks: TaskInstance[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(
    taskInstancesCollection(db, familyId),
    where('childId', '==', childId),
    where('scheduledDate', '==', scheduledDate),
    orderBy('orderIndex', 'asc'),
  );
  return onSnapshot(
    q,
    (snap) => onChange(snap.docs.map((d) => d.data())),
    (err) => onError?.(err),
  );
}

export function subscribeFamilyAlerts(
  db: Firestore,
  familyId: string,
  onChange: (alerts: FamilyAlert[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(alertsCollection(db, familyId), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => onChange(snap.docs.map((d) => d.data())),
    (err) => onError?.(err),
  );
}

export function subscribeChildGamification(
  db: Firestore,
  familyId: string,
  childId: string,
  callbacks: {
    onLedger: (entries: PointLedgerEntry[]) => void;
    onRedemptions: (redemptions: Redemption[]) => void;
    onSkills: (skills: SkillProgress[]) => void;
    onError?: (err: Error) => void;
  },
): Unsubscribe {
  const unsubLedger = onSnapshot(
    query(
      pointLedgerCollection(db, familyId),
      where('childId', '==', childId),
      orderBy('createdAt', 'asc'),
    ),
    (snap) => callbacks.onLedger(snap.docs.map((d) => d.data())),
    (err) => callbacks.onError?.(err),
  );

  const unsubRedemptions = onSnapshot(
    query(
      redemptionsCollection(db, familyId),
      where('childId', '==', childId),
      orderBy('requestedAt', 'asc'),
    ),
    (snap) => callbacks.onRedemptions(snap.docs.map((d) => d.data())),
    (err) => callbacks.onError?.(err),
  );

  const unsubSkills = onSnapshot(
    query(skillsProgressCollection(db, familyId), where('childId', '==', childId)),
    (snap) => callbacks.onSkills(snap.docs.map((d) => d.data())),
    (err) => callbacks.onError?.(err),
  );

  return () => {
    unsubLedger();
    unsubRedemptions();
    unsubSkills();
  };
}
