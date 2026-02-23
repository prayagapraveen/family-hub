import analytics from '@react-native-firebase/analytics';

export const analyticsService = {
  logEvent: async (eventName: string, params?: Record<string, any>): Promise<void> => {
    await analytics().logEvent(eventName, params);
  },

  logScreenView: async (screenName: string): Promise<void> => {
    await analytics().logScreenView({ screen_name: screenName, screen_class: screenName });
  },

  setUserId: async (userId: string): Promise<void> => {
    await analytics().setUserId(userId);
  },

  setUserProperty: async (name: string, value: string): Promise<void> => {
    await analytics().setUserProperty(name, value);
  },

  logEventCreated: async (eventType: string): Promise<void> => {
    await analytics().logEvent('event_created', { event_type: eventType });
  },

  logEventDeleted: async (): Promise<void> => {
    await analytics().logEvent('event_deleted');
  },

  logFamilyMemberAdded: async (relationship: string): Promise<void> => {
    await analytics().logEvent('family_member_added', { relationship });
  },

  logCalendarViewChanged: async (viewType: string): Promise<void> => {
    await analytics().logEvent('calendar_view_changed', { view_type: viewType });
  },

  logConflictDetected: async (conflictCount: number): Promise<void> => {
    await analytics().logEvent('conflict_detected', { count: conflictCount });
  },
};
