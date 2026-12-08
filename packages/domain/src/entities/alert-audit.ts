export type AlertType =
  | 'HELP_REQUESTED'
  | 'AWAITING_CONFIRMATION'
  | 'REDEMPTION_REQUESTED'
  | 'REDEMPTION_ON_HOLD_BALANCE';

export type AlertSeverity = 'INFO' | 'PRIORITY';

export interface FamilyAlert {
  id: string;
  familyId: string;
  childId: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  referenceId: string;
  read: boolean;
  createdAt: string;
  resolvedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  familyId: string;
  actorUid: string;
  actorRole: 'GUARDIAN' | 'CHILD' | 'SYSTEM';
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}
