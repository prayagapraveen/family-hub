import {
  getMessaging,
  getToken,
  onMessage,
  isSupported,
  deleteToken,
  Messaging,
  MessagePayload,
} from 'firebase/messaging';
import { app } from './firebase/app';
import { userService } from './firebase/userService';

let messagingInstance: Messaging | null = null;
let messagingInitPromise: Promise<Messaging | null> | null = null;
let foregroundUnsubscribe: (() => void) | null = null;
let foregroundHandler: ((payload: MessagePayload) => void) | null = null;

const getMessagingInstance = async (): Promise<Messaging | null> => {
  if (messagingInstance) return messagingInstance;
  if (!messagingInitPromise) {
    messagingInitPromise = isSupported()
      .then((supported) => {
        if (!supported) {
          console.warn('[notifications] Firebase messaging not supported in this browser');
          return null;
        }
        messagingInstance = getMessaging(app);
        return messagingInstance;
      })
      .catch((err) => {
        console.warn('[notifications] Failed to init messaging', err);
        return null;
      });
  }
  return messagingInitPromise;
};

const ensureServiceWorkerWithConfig = async (): Promise<ServiceWorkerRegistration | null> => {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
  await navigator.serviceWorker.ready;
  const config = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  };
  registration.active?.postMessage({ type: 'FIREBASE_CONFIG', config });
  return registration;
};

export const notificationService = {
  registerForPushNotifications: async (userId?: string): Promise<string | null> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      console.warn('[notifications] Notifications API not available');
      return null;
    }

    let permission = Notification.permission;
    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }
    if (permission !== 'granted') {
      console.warn('[notifications] Permission not granted:', permission);
      return null;
    }

    const messaging = await getMessagingInstance();
    if (!messaging) return null;

    const swRegistration = await ensureServiceWorkerWithConfig();
    const vapidKey = process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
      console.warn('[notifications] EXPO_PUBLIC_FIREBASE_VAPID_KEY not set');
      return null;
    }

    try {
      const token = await getToken(messaging, {
        vapidKey,
        serviceWorkerRegistration: swRegistration ?? undefined,
      });
      if (token && userId) {
        await userService.addFcmToken(userId, token);
      }
      return token;
    } catch (err) {
      console.warn('[notifications] getToken failed', err);
      return null;
    }
  },

  unregisterFromPushNotifications: async (userId?: string): Promise<void> => {
    const messaging = await getMessagingInstance();
    if (!messaging) return;
    try {
      const vapidKey = process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY;
      const token = vapidKey ? await getToken(messaging, { vapidKey }).catch(() => null) : null;
      await deleteToken(messaging);
      if (token && userId) {
        await userService.removeFcmToken(userId, token);
      }
    } catch (err) {
      console.warn('[notifications] unregister failed', err);
    }
  },

  // Local scheduling is no longer client-side: server-side Cloud Functions push
  // the daily summary and event reminders. These calls are kept as no-ops so
  // the existing call sites compile and we can delete them in a follow-up.
  scheduleDailySummary: async (
    _events: { title: string; startTime: string }[],
    _summaryTime: string,
  ): Promise<string> => {
    console.warn('[notifications] scheduleDailySummary is server-side now; client call is a no-op');
    return '';
  },

  scheduleEventReminder: async (
    _eventId: string,
    _eventTitle: string,
    _eventTime: string,
    _minutesBefore: number,
  ): Promise<string> => {
    console.warn('[notifications] scheduleEventReminder is server-side now; client call is a no-op');
    return '';
  },

  cancelNotification: async (_notificationId: string): Promise<void> => {
    // No-op on web — server-side scheduling means there are no client-side
    // pending notifications to cancel.
  },

  cancelAllNotifications: async (): Promise<void> => {
    // No-op on web (see cancelNotification).
  },

  setupNotificationHandler: async (
    handler?: (payload: MessagePayload) => void,
  ): Promise<void> => {
    foregroundHandler = handler ?? ((payload) => {
      console.info('[notifications] foreground message', payload);
    });
    const messaging = await getMessagingInstance();
    if (!messaging) return;
    if (foregroundUnsubscribe) {
      foregroundUnsubscribe();
      foregroundUnsubscribe = null;
    }
    foregroundUnsubscribe = onMessage(messaging, (payload) => {
      foregroundHandler?.(payload);
    });
  },
};
