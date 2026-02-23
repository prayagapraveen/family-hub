import { useMemo } from 'react';
import { useAppSelector } from '../store/hooks';
import { selectMemberNameMap } from '../store/slices/familySlice';
import { detectConflicts } from '../utils/conflictDetection';
import type { ConflictInfo } from '../types/event';

interface ProposedEvent {
  startTime: string;
  endTime: string;
  familyMemberId: string;
}

export function useConflictDetection(proposed: ProposedEvent | null, excludeEventId?: string): ConflictInfo[] {
  const allEvents = useAppSelector((state) => state.events.events);
  const memberNameMap = useAppSelector(selectMemberNameMap);

  return useMemo(() => {
    if (!proposed || !proposed.familyMemberId || !proposed.startTime || !proposed.endTime) {
      return [];
    }

    const eventsArray = Object.values(allEvents).filter(
      (e) => e.status !== 'cancelled' && e.id !== excludeEventId,
    );

    return detectConflicts(proposed, eventsArray as any, memberNameMap);
  }, [proposed, allEvents, memberNameMap, excludeEventId]);
}
