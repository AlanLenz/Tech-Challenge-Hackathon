import type { FamilyAlert, AuditLogEntry } from '../entities/alert-audit.js';
import type { AccessibilityPreferences, ChildProfile } from '../entities/child.js';
import type { Family, FamilyInvite, FamilyMember } from '../entities/family.js';
import type {
  Achievement,
  PointLedgerEntry,
  Redemption,
  Reward,
  SkillCategory,
  SkillProgress,
} from '../entities/gamification.js';
import type { SchoolEvent } from '../entities/school-event.js';
import type { TaskInstance, TaskTemplate } from '../entities/task.js';
import type {
  AlertRepository,
  AuditLogRepository,
  FamilyRepository,
  GamificationRepository,
  SchoolEventRepository,
  TaskRepository,
  TransactionRunner,
  UnitOfWorkRepositories,
} from './ports.js';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class InMemoryStore implements UnitOfWorkRepositories, TransactionRunner {
  private readonly familiesMap = new Map<string, Family>();
  private readonly membersMap = new Map<string, FamilyMember>();
  private readonly invitesMap = new Map<string, FamilyInvite>();
  private readonly childrenMap = new Map<string, ChildProfile>();
  private readonly templatesMap = new Map<string, TaskTemplate>();
  private readonly instancesMap = new Map<string, TaskInstance>();
  private readonly schoolEventsMap = new Map<string, SchoolEvent>();
  private readonly rewardsMap = new Map<string, Reward>();
  private readonly skillsMap = new Map<string, SkillProgress>();
  private readonly achievementsMap = new Map<string, Achievement>();
  private readonly ledgerMap = new Map<string, PointLedgerEntry>();
  private readonly redemptionsMap = new Map<string, Redemption>();
  private readonly alertsMap = new Map<string, FamilyAlert>();
  private readonly auditLogsList: AuditLogEntry[] = [];

  private txQueue: Promise<unknown> = Promise.resolve();

  public readonly families: FamilyRepository = {
    createFamily: async (family, ownerMember) => {
      this.familiesMap.set(family.id, clone(family));
      this.membersMap.set(`${family.id}:${ownerMember.uid}`, clone(ownerMember));
    },
    getFamily: async (familyId) => {
      const f = this.familiesMap.get(familyId);
      return f ? clone(f) : null;
    },
    getMember: async (familyId, uid) => {
      const m = this.membersMap.get(`${familyId}:${uid}`);
      return m ? clone(m) : null;
    },
    listMembers: async (familyId) =>
      Array.from(this.membersMap.values())
        .filter((m) => m.familyId === familyId)
        .map(clone),
    upsertMember: async (member) => {
      this.membersMap.set(`${member.familyId}:${member.uid}`, clone(member));
    },
    createInvite: async (invite) => {
      this.invitesMap.set(`${invite.familyId}:${invite.id}`, clone(invite));
    },
    getInviteByCode: async (familyId, code) => {
      let fallback: FamilyInvite | null = null;
      for (const inv of this.invitesMap.values()) {
        if (inv.familyId === familyId && inv.code === code) {
          if (inv.status === 'PENDING') return clone(inv);
          fallback ??= clone(inv);
        }
      }
      return fallback;
    },
    listInvites: async (familyId) =>
      Array.from(this.invitesMap.values())
        .filter((inv) => inv.familyId === familyId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(clone),
    updateInvite: async (invite) => {
      this.invitesMap.set(`${invite.familyId}:${invite.id}`, clone(invite));
    },
    upsertChild: async (child) => {
      this.childrenMap.set(`${child.familyId}:${child.id}`, clone(child));
    },
    getChild: async (familyId, childId) => {
      const c = this.childrenMap.get(`${familyId}:${childId}`);
      return c ? clone(c) : null;
    },
    listChildren: async (familyId) =>
      Array.from(this.childrenMap.values())
        .filter((c) => c.familyId === familyId)
        .map(clone),
    updateChildAccessibilityPrefs: async (
      familyId: string,
      childId: string,
      prefs: AccessibilityPreferences,
      updatedAt: string,
    ) => {
      const key = `${familyId}:${childId}`;
      const existing = this.childrenMap.get(key);
      if (existing) {
        this.childrenMap.set(key, {
          ...existing,
          accessibilityPrefs: clone(prefs),
          updatedAt,
        });
      }
    },
  };

  public readonly tasks: TaskRepository = {
    upsertTemplate: async (template) => {
      this.templatesMap.set(`${template.familyId}:${template.id}`, clone(template));
    },
    getTemplate: async (familyId, templateId) => {
      const t = this.templatesMap.get(`${familyId}:${templateId}`);
      return t ? clone(t) : null;
    },
    listTemplatesByChild: async (familyId, childId) =>
      Array.from(this.templatesMap.values())
        .filter((t) => t.familyId === familyId && t.childId === childId)
        .map(clone),
    saveInstances: async (instances) => {
      for (const instance of instances) {
        this.instancesMap.set(`${instance.familyId}:${instance.id}`, clone(instance));
      }
    },
    upsertInstance: async (instance) => {
      this.instancesMap.set(`${instance.familyId}:${instance.id}`, clone(instance));
    },
    deleteInstance: async (familyId, instanceId) => {
      this.instancesMap.delete(`${familyId}:${instanceId}`);
    },
    getInstance: async (familyId, instanceId) => {
      const i = this.instancesMap.get(`${familyId}:${instanceId}`);
      return i ? clone(i) : null;
    },
    listInstancesByChildAndDate: async (familyId, childId, scheduledDate) =>
      Array.from(this.instancesMap.values())
        .filter(
          (i) =>
            i.familyId === familyId && i.childId === childId && i.scheduledDate === scheduledDate,
        )
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map(clone),
    listInstancesByTemplate: async (familyId, templateId) =>
      Array.from(this.instancesMap.values())
        .filter((i) => i.familyId === familyId && i.templateId === templateId)
        .map(clone),
    listInstancesByFamilyAndDateRange: async (familyId, startDate, endDate, childId) =>
      Array.from(this.instancesMap.values())
        .filter(
          (i) =>
            i.familyId === familyId &&
            i.scheduledDate >= startDate &&
            i.scheduledDate <= endDate &&
            (childId ? i.childId === childId : true),
        )
        .sort(
          (a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.orderIndex - b.orderIndex,
        )
        .map(clone),
  };

  public readonly schoolEvents: SchoolEventRepository = {
    upsertEvent: async (event) => {
      this.schoolEventsMap.set(`${event.familyId}:${event.id}`, clone(event));
    },
    deleteEvent: async (familyId, eventId) => {
      this.schoolEventsMap.delete(`${familyId}:${eventId}`);
    },
    listEventsByDateRange: async (familyId, startDate, endDate, childId) =>
      Array.from(this.schoolEventsMap.values())
        .filter(
          (e) =>
            e.familyId === familyId &&
            e.date >= startDate &&
            e.date <= endDate &&
            (childId ? e.childId === childId : true),
        )
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(clone),
  };

  public readonly gamification: GamificationRepository = {
    upsertReward: async (reward) => {
      this.rewardsMap.set(`${reward.familyId}:${reward.id}`, clone(reward));
    },
    getReward: async (familyId, rewardId) => {
      const r = this.rewardsMap.get(`${familyId}:${rewardId}`);
      return r ? clone(r) : null;
    },
    listRewards: async (familyId) =>
      Array.from(this.rewardsMap.values())
        .filter((r) => r.familyId === familyId)
        .map(clone),
    getSkillProgress: async (familyId, childId, category: SkillCategory) => {
      const s = this.skillsMap.get(`${familyId}:${childId}_${category}`);
      return s ? clone(s) : null;
    },
    listSkillsProgress: async (familyId, childId) =>
      Array.from(this.skillsMap.values())
        .filter((s) => s.familyId === familyId && s.childId === childId)
        .map(clone),
    upsertSkillProgress: async (progress) => {
      this.skillsMap.set(`${progress.familyId}:${progress.id}`, clone(progress));
    },
    listAchievements: async (familyId, childId) =>
      Array.from(this.achievementsMap.entries())
        .filter(([key]) => key.startsWith(`${familyId}:${childId}:`))
        .map(([, val]) => clone(val)),
    saveAchievements: async (familyId, childId, achievements) => {
      for (const item of achievements) {
        const key = `${familyId}:${childId}:${item.code}`;
        if (!this.achievementsMap.has(key)) {
          this.achievementsMap.set(key, clone(item));
        }
      }
    },
    listLedgerEntries: async (familyId, childId) =>
      Array.from(this.ledgerMap.values())
        .filter((l) => l.familyId === familyId && l.childId === childId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map(clone),
    getLedgerEntry: async (familyId, entryId) => {
      const e = this.ledgerMap.get(`${familyId}:${entryId}`);
      return e ? clone(e) : null;
    },
    saveLedgerEntry: async (entry) => {
      this.ledgerMap.set(`${entry.familyId}:${entry.id}`, clone(entry));
    },
    createLedgerEntryIfAbsent: async (entry) => {
      const key = `${entry.familyId}:${entry.id}`;
      if (this.ledgerMap.has(key)) {
        return false;
      }
      this.ledgerMap.set(key, clone(entry));
      return true;
    },
    listRedemptions: async (familyId, childId) =>
      Array.from(this.redemptionsMap.values())
        .filter((r) => r.familyId === familyId && r.childId === childId)
        .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))
        .map(clone),
    getRedemptionByIdempotencyKey: async (familyId, childId, idempotencyKey) => {
      for (const r of this.redemptionsMap.values()) {
        if (
          r.familyId === familyId &&
          r.childId === childId &&
          r.idempotencyKey === idempotencyKey
        ) {
          return clone(r);
        }
      }
      return null;
    },
    getRedemption: async (familyId, redemptionId) => {
      const r = this.redemptionsMap.get(`${familyId}:${redemptionId}`);
      return r ? clone(r) : null;
    },
    upsertRedemption: async (redemption) => {
      this.redemptionsMap.set(`${redemption.familyId}:${redemption.id}`, clone(redemption));
    },
  };

  public readonly alerts: AlertRepository = {
    upsertAlert: async (alert) => {
      this.alertsMap.set(`${alert.familyId}:${alert.id}`, clone(alert));
    },
    listAlerts: async (familyId) =>
      Array.from(this.alertsMap.values())
        .filter((a) => a.familyId === familyId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(clone),
  };

  public readonly auditLogs: AuditLogRepository = {
    append: async (entry) => {
      this.auditLogsList.push(clone(entry));
    },
    listByFamily: async (familyId) =>
      this.auditLogsList.filter((a) => a.familyId === familyId).map(clone),
  };

  /**
   * Serializes transactions in-memory to emulate Firestore runTransaction atomicity
   * for concurrency/idempotency tests.
   */
  public runInTransaction<T>(work: (repos: UnitOfWorkRepositories) => Promise<T>): Promise<T> {
    const run = this.txQueue.then(() => work(this));
    this.txQueue = run.catch(() => undefined);
    return run;
  }
}
