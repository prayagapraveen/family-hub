import {
  getAnalytics,
  isSupported,
  logEvent,
  setUserId,
  setUserProperties,
  Analytics,
} from 'firebase/analytics';
import { app } from './firebase/app';

let analyticsInstance: Analytics | null = null;
let initPromise: Promise<Analytics | null> | null = null;

const getAnalyticsInstance = async (): Promise<Analytics | null> => {
  if (analyticsInstance) return analyticsInstance;
  if (!initPromise) {
    initPromise = isSupported()
      .then((supported) => (supported ? (analyticsInstance = getAnalytics(app)) : null))
      .catch(() => null);
  }
  return initPromise;
};

export const analyticsService = {
  logEvent: async (eventName: string, params?: Record<string, any>): Promise<void> => {
    const a = await getAnalyticsInstance();
    if (a) logEvent(a, eventName, params);
  },

  logScreenView: async (screenName: string): Promise<void> => {
    const a = await getAnalyticsInstance();
    if (a) logEvent(a, 'screen_view', { screen_name: screenName, screen_class: screenName });
  },

  setUserId: async (userId: string): Promise<void> => {
    const a = await getAnalyticsInstance();
    if (a) setUserId(a, userId);
  },

  setUserProperty: async (name: string, value: string): Promise<void> => {
    const a = await getAnalyticsInstance();
    if (a) setUserProperties(a, { [name]: value });
  },

  logEventCreated: async (eventType: string): Promise<void> => {
    const a = await getAnalyticsInstance();
    if (a) logEvent(a, 'event_created', { event_type: eventType });
  },

  logEventDeleted: async (): Promise<void> => {
    const a = await getAnalyticsInstance();
    if (a) logEvent(a, 'event_deleted');
  },

  logFamilyMemberAdded: async (relationship: string): Promise<void> => {
    const a = await getAnalyticsInstance();
    if (a) logEvent(a, 'family_member_added', { relationship });
  },

  logCalendarViewChanged: async (viewType: string): Promise<void> => {
    const a = await getAnalyticsInstance();
    if (a) logEvent(a, 'calendar_view_changed', { view_type: viewType });
  },

  logConflictDetected: async (conflictCount: number): Promise<void> => {
    const a = await getAnalyticsInstance();
    if (a) logEvent(a, 'conflict_detected', { count: conflictCount });
  },
};
