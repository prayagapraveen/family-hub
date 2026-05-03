export enum EventStatus {
  ACTIVE = 'active',
  CANCELLED = 'cancelled',
  RESCHEDULED = 'rescheduled',
}

export enum RecurrenceType {
  NONE = 'none',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
}

export interface RecurrenceRule {
  type: RecurrenceType;
  interval: number;
  endDate?: string;
}

export interface EventLabel {
  id: string;
  name: string;
  color: string;
  userId: string;
}

export interface FamilyEvent {
  id: string;
  userId: string;
  familyMemberId: string;
  title: string;
  location?: string;
  startTime: string;
  endTime: string;
  notes?: string;
  thingsToBring?: string;
  externalAttendee?: string;
  recurrence: RecurrenceRule;
  labelId?: string;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
}

export enum OverlapType {
  BEFORE = 'before',
  DURING = 'during',
  AFTER = 'after',
}

export interface ConflictInfo {
  conflictingEvent: FamilyEvent;
  memberName: string;
  overlapType: OverlapType;
}
