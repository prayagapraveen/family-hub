import { FamilyEvent } from './event';

export enum CalendarViewType {
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month',
  LIST = 'list',
}

export interface CalendarFilter {
  memberIds: string[];
  labelIds: string[];
}

export interface DayEvents {
  date: string;
  events: FamilyEvent[];
}
