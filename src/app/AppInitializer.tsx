import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { useEffect } from 'react';
import { useAppDispatch } from '../store/hooks';
import { loadPreferences } from '../store/slices/settingsSlice';

export function AppInitializer() {
  const dispatch = useAppDispatch();

  // Listen for auth state changes
  useAuth();

  // Set up notification handler and registration
  useNotifications();

  // Load persisted settings
  useEffect(() => {
    dispatch(loadPreferences());
  }, [dispatch]);

  return null;
}
