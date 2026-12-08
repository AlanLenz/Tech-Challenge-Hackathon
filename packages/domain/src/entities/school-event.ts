export type SchoolEventType = 'EXAM' | 'ASSIGNMENT' | 'EVENT';

export interface SchoolEvent {
  id: string;
  familyId: string;
  childId: string;
  title: string;
  description?: string;
  type: SchoolEventType;
  /** YYYY-MM-DD */
  date: string;
  time?: string;
  subject?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
