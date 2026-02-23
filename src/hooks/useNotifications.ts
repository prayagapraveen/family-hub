import { useEffect } from 'react';
import { useAppSelector } from '../store/hooks';
import { notificationService } from '../services/notificationService';

export function useNotifications() {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { pushEnabled } = useAppSelector((state) => state.settings.notifications);

  useEffect(() => {
    notificationService.setupNotificationHandler();
  }, []);

  useEffect(() => {
    if (isAuthenticated && pushEnabled) {
      notificationService.registerForPushNotifications();
    }
  }, [isAuthenticated, pushEnabled]);
}
