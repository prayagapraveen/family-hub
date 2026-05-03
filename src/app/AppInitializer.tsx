import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loadPreferences } from '../store/slices/settingsSlice';
import { fetchTitlePresets, seedTitlePresets } from '../store/slices/titlePresetsSlice';

export function AppInitializer() {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.uid);

  // Listen for auth state changes
  useAuth();

  // Set up notification handler and registration
  useNotifications();

  // Load persisted settings
  useEffect(() => {
    dispatch(loadPreferences());
  }, [dispatch]);

  // Once we know who the user is, fetch their title presets and seed defaults
  // if they have none. Idempotent — seedTitlePresets no-ops on subsequent runs.
  useEffect(() => {
    if (!userId) return;
    dispatch(fetchTitlePresets(userId)).then(() => {
      dispatch(seedTitlePresets(userId));
    });
  }, [dispatch, userId]);

  return null;
}
