import { useEffect, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchFamilyMembers, setMembers } from '../store/slices/familySlice';
import { familyService } from '../services/firebase/familyService';

export function useFamilyMembers() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { members, isLoading, error } = useAppSelector((state) => state.family);

  // Set up real-time listener
  useEffect(() => {
    if (!user) return;

    const unsubscribe = familyService.onFamilyMembersChanged(user.uid, (updatedMembers) => {
      dispatch(setMembers(updatedMembers as any));
    });

    return unsubscribe;
  }, [user, dispatch]);

  const refresh = useCallback(() => {
    if (user) dispatch(fetchFamilyMembers(user.uid));
  }, [user, dispatch]);

  return { members, isLoading, error, refresh };
}
