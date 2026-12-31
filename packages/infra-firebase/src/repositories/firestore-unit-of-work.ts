import {
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  setDoc,
  where,
  type DocumentData,
  type DocumentReference,
  type Firestore,
  type Transaction,
} from 'firebase/firestore';
import type {
  AccessibilityPreferences,
  Achievement,
  AlertRepository,
  AuditLogEntry,
  AuditLogRepository,
  ChildProfile,
  Family,
  FamilyAlert,
  FamilyInvite,
  FamilyMember,
  FamilyRepository,
  GamificationRepository,
  PointLedgerEntry,
  Redemption,
  Reward,
  SchoolEvent,
  SchoolEventRepository,
  SkillCategory,
  SkillProgress,
  TaskInstance,
  TaskRepository,
  TaskTemplate,
  TransactionRunner,
  UnitOfWorkRepositories,
} from '@parenting-tools/domain';
import {
  achievementsCollection,
  alertsCollection,
  auditLogsCollection,
  childrenCollection,
  familyDocRef,
  invitesCollection,
  membersCollection,
  pointLedgerCollection,
  redemptionsCollection,
  rewardsCollection,
  schoolEventsCollection,
  skillsProgressCollection,
  stripUndefined,
  taskInstancesCollection,
  taskTemplatesCollection,
} from '../collections.js';

function createScopedRepositories(db: Firestore, tx?: Transaction): UnitOfWorkRepositories {
  const getOne = async <T extends DocumentData>(
    ref: DocumentReference<T, DocumentData>,
  ): Promise<T | null> => {
    const snap = tx ? await tx.get(ref) : await getDoc(ref);
    return snap.exists() ? snap.data() : null;
  };

  const setOne = async <T extends DocumentData>(
    ref: DocumentReference<T, DocumentData>,
    data: T,
  ): Promise<void> => {
    const clean = stripUndefined(data);
    if (tx) {
      tx.set(ref, clean);
    } else {
      await setDoc(ref, clean);
    }
  };

  const families: FamilyRepository = {
    createFamily: async (family: Family, ownerMember: FamilyMember) => {
      await setOne(familyDocRef(db, family.id), family);
      await setOne(doc(membersCollection(db, family.id), ownerMember.uid), ownerMember);
    },
    getFamily: async (familyId) => getOne(familyDocRef(db, familyId)),
    getMember: async (familyId, uid) => getOne(doc(membersCollection(db, familyId), uid)),
    listMembers: async (familyId) => {
      const snap = await getDocs(membersCollection(db, familyId));
      return snap.docs.map((d) => d.data());
    },
    upsertMember: async (member) =>
      setOne(doc(membersCollection(db, member.familyId), member.uid), member),
    createInvite: async (invite) =>
      setOne(doc(invitesCollection(db, invite.familyId), invite.id), invite),
    getInviteByCode: async (familyId, code) => {
      const snap = await getDocs(
        query(
          invitesCollection(db, familyId),
          where('code', '==', code),
          where('status', '==', 'PENDING'),
        ),
      );
      const first = snap.docs[0];
      return first ? first.data() : null;
    },
    listInvites: async (familyId) => {
      const snap = await getDocs(invitesCollection(db, familyId));
      return snap.docs.map((d) => d.data()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    updateInvite: async (invite: FamilyInvite) =>
      setOne(doc(invitesCollection(db, invite.familyId), invite.id), invite),
    upsertChild: async (child: ChildProfile) =>
      setOne(doc(childrenCollection(db, child.familyId), child.id), child),
    getChild: async (familyId, childId) => getOne(doc(childrenCollection(db, familyId), childId)),
    listChildren: async (familyId) => {
      const snap = await getDocs(childrenCollection(db, familyId));
      return snap.docs.map((d) => d.data());
    },
    updateChildAccessibilityPrefs: async (
      familyId: string,
      childId: string,
      accessibilityPrefs: AccessibilityPreferences,
      updatedAt: string,
    ) => {
      const ref = doc(childrenCollection(db, familyId), childId);
      if (tx) {
        tx.update(ref, { accessibilityPrefs, updatedAt });
      } else {
        const existing = await getOne(ref);
        if (existing) {
          await setOne(ref, {
            ...existing,
            accessibilityPrefs,
            updatedAt,
          });
        }
      }
    },
  };

  const tasks: TaskRepository = {
    upsertTemplate: async (template: TaskTemplate) =>
      setOne(doc(taskTemplatesCollection(db, template.familyId), template.id), template),
    getTemplate: async (familyId, templateId) =>
      getOne(doc(taskTemplatesCollection(db, familyId), templateId)),
    listTemplatesByChild: async (familyId, childId) => {
      const snap = await getDocs(
        query(taskTemplatesCollection(db, familyId), where('childId', '==', childId)),
      );
      return snap.docs.map((d) => d.data());
    },
    saveInstances: async (instances) => {
      for (const instance of instances) {
        await setOne(doc(taskInstancesCollection(db, instance.familyId), instance.id), instance);
      }
    },
    upsertInstance: async (instance: TaskInstance) =>
      setOne(doc(taskInstancesCollection(db, instance.familyId), instance.id), instance),
    deleteInstance: async (familyId, instanceId) => {
      const ref = doc(taskInstancesCollection(db, familyId), instanceId);
      if (tx) {
        tx.delete(ref);
      } else {
        await deleteDoc(ref);
      }
    },
    getInstance: async (familyId, instanceId) =>
      getOne(doc(taskInstancesCollection(db, familyId), instanceId)),
    listInstancesByChildAndDate: async (familyId, childId, scheduledDate) => {
      const snap = await getDocs(
        query(
          taskInstancesCollection(db, familyId),
          where('childId', '==', childId),
          where('scheduledDate', '==', scheduledDate),
          orderBy('orderIndex', 'asc'),
        ),
      );
      return snap.docs.map((d) => d.data());
    },
    listInstancesByTemplate: async (familyId, templateId) => {
      const instancesSnap = await getDocs(
        query(taskInstancesCollection(db, familyId), where('templateId', '==', templateId)),
      );
      return instancesSnap.docs.map((d) => d.data());
    },
    listInstancesByFamilyAndDateRange: async (familyId, startDate, endDate, childId) => {
      const constraints = [
        where('scheduledDate', '>=', startDate),
        where('scheduledDate', '<=', endDate),
      ];
      const snap = await getDocs(query(taskInstancesCollection(db, familyId), ...constraints));
      return snap.docs
        .map((d) => d.data())
        .filter((i) => (childId ? i.childId === childId : true))
        .sort(
          (a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.orderIndex - b.orderIndex,
        );
    },
  };

  const schoolEvents: SchoolEventRepository = {
    upsertEvent: async (event: SchoolEvent) =>
      setOne(doc(schoolEventsCollection(db, event.familyId), event.id), event),
    deleteEvent: async (familyId, eventId) => {
      const ref = doc(schoolEventsCollection(db, familyId), eventId);
      if (tx) {
        tx.delete(ref);
      } else {
        await deleteDoc(ref);
      }
    },
    listEventsByDateRange: async (familyId, startDate, endDate, childId) => {
      const snap = await getDocs(
        query(
          schoolEventsCollection(db, familyId),
          where('date', '>=', startDate),
          where('date', '<=', endDate),
        ),
      );
      return snap.docs
        .map((d) => d.data())
        .filter((e) => (childId ? e.childId === childId : true))
        .sort((a, b) => a.date.localeCompare(b.date));
    },
  };

  const gamification: GamificationRepository = {
    upsertReward: async (reward: Reward) =>
      setOne(doc(rewardsCollection(db, reward.familyId), reward.id), reward),
    getReward: async (familyId, rewardId) => getOne(doc(rewardsCollection(db, familyId), rewardId)),
    listRewards: async (familyId) => {
      const snap = await getDocs(rewardsCollection(db, familyId));
      return snap.docs.map((d) => d.data());
    },
    getSkillProgress: async (familyId, childId, category: SkillCategory) =>
      getOne(doc(skillsProgressCollection(db, familyId), `${childId}_${category}`)),
    listSkillsProgress: async (familyId, childId) => {
      const snap = await getDocs(
        query(skillsProgressCollection(db, familyId), where('childId', '==', childId)),
      );
      return snap.docs.map((d) => d.data());
    },
    upsertSkillProgress: async (progress: SkillProgress) =>
      setOne(doc(skillsProgressCollection(db, progress.familyId), progress.id), progress),
    listAchievements: async (familyId, childId) => {
      const snap = await getDocs(
        query(achievementsCollection(db, familyId), where('childId', '==', childId)),
      );
      return snap.docs.map((d) => {
        const { childId: _omit, ...achievement } = d.data();
        void _omit;
        return achievement;
      });
    },
    saveAchievements: async (familyId, childId, achievements: readonly Achievement[]) => {
      for (const item of achievements) {
        await setOne(doc(achievementsCollection(db, familyId), `${childId}_${item.code}`), {
          ...item,
          childId,
        });
      }
    },
    listLedgerEntries: async (familyId, childId) => {
      const snap = await getDocs(
        query(
          pointLedgerCollection(db, familyId),
          where('childId', '==', childId),
          orderBy('createdAt', 'asc'),
        ),
      );
      return snap.docs.map((d) => d.data());
    },
    getLedgerEntry: async (familyId, entryId) =>
      getOne(doc(pointLedgerCollection(db, familyId), entryId)),
    saveLedgerEntry: async (entry: PointLedgerEntry) =>
      setOne(doc(pointLedgerCollection(db, entry.familyId), entry.id), entry),
    createLedgerEntryIfAbsent: async (entry: PointLedgerEntry) => {
      const ref = doc(pointLedgerCollection(db, entry.familyId), entry.id);
      const existing = await getOne(ref);
      if (existing) return false;
      await setOne(ref, entry);
      return true;
    },
    listRedemptions: async (familyId, childId) => {
      const snap = await getDocs(
        query(
          redemptionsCollection(db, familyId),
          where('childId', '==', childId),
          orderBy('requestedAt', 'asc'),
        ),
      );
      return snap.docs.map((d) => d.data());
    },
    getRedemptionByIdempotencyKey: async (familyId, childId, idempotencyKey) => {
      const snap = await getDocs(
        query(
          redemptionsCollection(db, familyId),
          where('childId', '==', childId),
          where('idempotencyKey', '==', idempotencyKey),
        ),
      );
      const first = snap.docs[0];
      return first ? first.data() : null;
    },
    getRedemption: async (familyId, redemptionId) =>
      getOne(doc(redemptionsCollection(db, familyId), redemptionId)),
    upsertRedemption: async (redemption: Redemption) =>
      setOne(doc(redemptionsCollection(db, redemption.familyId), redemption.id), redemption),
  };

  const alerts: AlertRepository = {
    upsertAlert: async (alert: FamilyAlert) =>
      setOne(doc(alertsCollection(db, alert.familyId), alert.id), alert),
    listAlerts: async (familyId) => {
      const snap = await getDocs(
        query(alertsCollection(db, familyId), orderBy('createdAt', 'desc')),
      );
      return snap.docs.map((d) => d.data());
    },
  };

  const auditLogs: AuditLogRepository = {
    append: async (entry: AuditLogEntry) =>
      setOne(doc(auditLogsCollection(db, entry.familyId), entry.id), entry),
    listByFamily: async (familyId) => {
      const snap = await getDocs(
        query(auditLogsCollection(db, familyId), orderBy('createdAt', 'desc')),
      );
      return snap.docs.map((d) => d.data());
    },
  };

  return { families, tasks, schoolEvents, gamification, alerts, auditLogs };
}

export class FirestoreTransactionRunner implements TransactionRunner {
  public readonly direct: UnitOfWorkRepositories;

  constructor(private readonly db: Firestore) {
    this.direct = createScopedRepositories(db);
  }

  public async runInTransaction<T>(
    work: (repos: UnitOfWorkRepositories) => Promise<T>,
  ): Promise<T> {
    return runTransaction(this.db, async (tx) => {
      const scoped = createScopedRepositories(this.db, tx);
      return work(scoped);
    });
  }
}
