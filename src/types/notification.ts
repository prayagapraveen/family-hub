import { CalendarViewType } from './calendar';

export interface NotificationPreference {
  dailySummaryEnabled: boolean;
  dailySummaryTime: string;
  eventReminderMinutes: number;
  pushEnabled: boolean;
}

export interface ThemePreference {
  mode: 'light' | 'dark' | 'system';
  accentColor: string;
}

export interface UserPreferences {
  notifications: NotificationPreference;
  theme: ThemePreference;
  defaultCalendarView: CalendarViewType;
}
