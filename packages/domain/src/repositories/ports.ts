import type { FamilyAlert, AuditLogEntry } from '../entities/alert-audit.js';
import type { ChildProfile, AccessibilityPreferences } from '../entities/child.js';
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

export interface FamilyRepository {
  createFamily(family: Family, ownerMember: FamilyMember): Promise<void>;
  getFamily(familyId: string): Promise<Family | null>;
  getMember(familyId: string, uid: string): Promise<FamilyMember | null>;
  listMembers(familyId: string): Promise<FamilyMember[]>;
  upsertMember(member: FamilyMember): Promise<void>;
  createInvite(invite: FamilyInvite): Promise<void>;
  getInviteByCode(familyId: string, code: string): Promise<FamilyInvite | null>;
  listInvites(familyId: string): Promise<FamilyInvite[]>;
  updateInvite(invite: FamilyInvite): Promise<void>;
  upsertChild(child: ChildProfile): Promise<void>;
  getChild(familyId: string, childId: string): Promise<ChildProfile | null>;
  listChildren(familyId: string): Promise<ChildProfile[]>;
  updateChildAccessibilityPrefs(
    familyId: string,
    childId: string,
    prefs: AccessibilityPreferences,
    updatedAt: string,
  ): Promise<void>;
}

export interface TaskRepository {
  upsertTemplate(template: TaskTemplate): Promise<void>;
  getTemplate(familyId: string, templateId: string): Promise<TaskTemplate | null>;
  listTemplatesByChild(familyId: string, childId: string): Promise<TaskTemplate[]>;
  saveInstances(instances: readonly TaskInstance[]): Promise<void>;
  upsertInstance(instance: TaskInstance): Promise<void>;
  /** Only for not-yet-started occurrences made obsolete by a template change. */
  deleteInstance(familyId: string, instanceId: string): Promise<void>;
  getInstance(familyId: string, instanceId: string): Promise<TaskInstance | null>;
  listInstancesByChildAndDate(
    familyId: string,
    childId: string,
    scheduledDate: string,
  ): Promise<TaskInstance[]>;
  listInstancesByTemplate(familyId: string, templateId: string): Promise<TaskInstance[]>;
  listInstancesByFamilyAndDateRange(
    familyId: string,
    startDate: string,
    endDate: string,
    childId?: string,
  ): Promise<TaskInstance[]>;
}

export interface SchoolEventRepository {
  upsertEvent(event: SchoolEvent): Promise<void>;
  deleteEvent(familyId: string, eventId: string): Promise<void>;
  listEventsByDateRange(
    familyId: string,
    startDate: string,
    endDate: string,
    childId?: string,
  ): Promise<SchoolEvent[]>;
}

export interface GamificationRepository {
  upsertReward(reward: Reward): Promise<void>;
  getReward(familyId: string, rewardId: string): Promise<Reward | null>;
  listRewards(familyId: string): Promise<Reward[]>;
  getSkillProgress(
    familyId: string,
    childId: string,
    category: SkillCategory,
  ): Promise<SkillProgress | null>;
  listSkillsProgress(familyId: string, childId: string): Promise<SkillProgress[]>;
  upsertSkillProgress(progress: SkillProgress): Promise<void>;
  listAchievements(familyId: string, childId: string): Promise<Achievement[]>;
  saveAchievements(
    familyId: string,
    childId: string,
    achievements: readonly Achievement[],
  ): Promise<void>;
  listLedgerEntries(familyId: string, childId: string): Promise<PointLedgerEntry[]>;
  getLedgerEntry(familyId: string, entryId: string): Promise<PointLedgerEntry | null>;
  saveLedgerEntry(entry: PointLedgerEntry): Promise<void>;
  createLedgerEntryIfAbsent(entry: PointLedgerEntry): Promise<boolean>;
  listRedemptions(familyId: string, childId: string): Promise<Redemption[]>;
  getRedemptionByIdempotencyKey(
    familyId: string,
    childId: string,
    idempotencyKey: string,
  ): Promise<Redemption | null>;
  getRedemption(familyId: string, redemptionId: string): Promise<Redemption | null>;
  upsertRedemption(redemption: Redemption): Promise<void>;
}

export interface AlertRepository {
  upsertAlert(alert: FamilyAlert): Promise<void>;
  listAlerts(familyId: string): Promise<FamilyAlert[]>;
}

export interface AuditLogRepository {
  append(entry: AuditLogEntry): Promise<void>;
  listByFamily(familyId: string): Promise<AuditLogEntry[]>;
}

export interface UnitOfWorkRepositories {
  families: FamilyRepository;
  tasks: TaskRepository;
  schoolEvents: SchoolEventRepository;
  gamification: GamificationRepository;
  alerts: AlertRepository;
  auditLogs: AuditLogRepository;
}

export interface TransactionRunner {
  runInTransaction<T>(work: (repos: UnitOfWorkRepositories) => Promise<T>): Promise<T>;
}
