import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loadPreferences } from '../store/slices/settingsSlice';
import { fetchTitlePresets, seedTitlePresets } from '../store/slices/titlePresetsSlice';
import { setMembers } from '../store/slices/familySlice';
import { familyService } from '../services/firebase/familyService';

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

  // Subscribe to family members so they're available everywhere (modals,
  // pickers, list/detail screens) without each surface having to fetch.
  useEffect(() => {
    if (!userId) return;
    const unsubscribe = familyService.onFamilyMembersChanged(userId, (members) => {
      dispatch(setMembers(members as any));
    });
    return unsubscribe;
  }, [dispatch, userId]);

  return null;
}
