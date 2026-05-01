import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export const notificationService = {
  registerForPushNotifications: async (): Promise<string | null> => {
    if (!Device.isDevice) {
      console.warn('Push notifications require a physical device');
      return null;
    }
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.HIGH,
      });
      await Notifications.setNotificationChannelAsync('daily-summary', {
        name: 'Daily Summary',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
      await Notifications.setNotificationChannelAsync('event-reminder', {
        name: 'Event Reminders',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token.data;
  },

  scheduleDailySummary: async (
    events: { title: string; startTime: string }[],
    summaryTime: string,
  ): Promise<string> => {
    const [hours, minutes] = summaryTime.split(':').map(Number);
    const eventCount = events.length;
    const body =
      eventCount === 0
        ? 'No events scheduled for tomorrow.'
        : `${eventCount} event(s) tomorrow: ${events
            .slice(0, 3)
            .map((e) => e.title)
            .join(', ')}${eventCount > 3 ? '...' : ''}`;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Tomorrow's Schedule",
        body,
        ...(Platform.OS === 'android' && { channelId: 'daily-summary' }),
      } as Notifications.NotificationContentInput,
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: hours,
        minute: minutes,
      },
    });
    return id;
  },

  scheduleEventReminder: async (
    eventId: string,
    eventTitle: string,
    eventTime: string,
    minutesBefore: number,
  ): Promise<string> => {
    const triggerDate = new Date(new Date(eventTime).getTime() - minutesBefore * 60 * 1000);
    if (triggerDate <= new Date()) return '';

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Event Reminder',
        body: `${eventTitle} starts in ${minutesBefore} minutes`,
        data: { eventId },
        ...(Platform.OS === 'android' && { channelId: 'event-reminder' }),
      } as Notifications.NotificationContentInput,
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
      },
    });
    return id;
  },

  cancelNotification: async (notificationId: string): Promise<void> => {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  },

  cancelAllNotifications: async (): Promise<void> => {
    await Notifications.cancelAllScheduledNotificationsAsync();
  },

  setupNotificationHandler: () => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  },
};
