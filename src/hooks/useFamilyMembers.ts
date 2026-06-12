import { useAppSelector } from '../store/hooks';

/**
 * Family members are loaded centrally in AppInitializer (subscribed to
 * `families/{familyId}/members`). This hook simply returns the current
 * Redux state — no per-screen subscription or refresh needed.
 */
export function useFamilyMembers() {
  const { members, isLoading, error } = useAppSelector((state) => state.family);
  return { members, isLoading, error };
}
