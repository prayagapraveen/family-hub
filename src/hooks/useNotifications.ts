import { useEffect, useRef } from 'react';
import { useAppSelector } from '../store/hooks';
import { notificationService } from '../services/notificationService';

export function useNotifications() {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const { pushEnabled } = useAppSelector((state) => state.settings.notifications);
  const lastEnabledFor = useRef<string | null>(null);

  useEffect(() => {
    notificationService.setupNotificationHandler();
  }, []);

  useEffect(() => {
    const uid = user?.uid;
    if (isAuthenticated && pushEnabled && uid) {
      if (lastEnabledFor.current !== uid) {
        notificationService.registerForPushNotifications(uid);
        lastEnabledFor.current = uid;
      }
    } else if (!pushEnabled && lastEnabledFor.current) {
      notificationService.unregisterFromPushNotifications(lastEnabledFor.current);
      lastEnabledFor.current = null;
    }
  }, [isAuthenticated, pushEnabled, user?.uid]);
}
