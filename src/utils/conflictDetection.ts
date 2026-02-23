import { FamilyEvent, ConflictInfo, OverlapType, EventStatus } from '../types';
import { getConflictWindow, isWithinWindow } from './dateTime';
import { parseISO, isBefore } from 'date-fns';

export function detectConflicts(
  proposedEvent: { startTime: string; endTime: string; familyMemberId: string },
  familyEvents: FamilyEvent[],
  memberNameMap: Record<string, string>,
): ConflictInfo[] {
  const { windowStart, windowEnd } = getConflictWindow(proposedEvent.startTime, proposedEvent.endTime);
  const conflicts: ConflictInfo[] = [];
  const proposedStart = parseISO(proposedEvent.startTime);
  const proposedEnd = parseISO(proposedEvent.endTime);

  for (const event of familyEvents) {
    if (event.familyMemberId === proposedEvent.familyMemberId || event.status === EventStatus.CANCELLED) continue;
    if (!isWithinWindow(event.startTime, event.endTime, windowStart, windowEnd)) continue;

    const eventStart = parseISO(event.startTime);
    const eventEnd = parseISO(event.endTime);
    let overlapType: OverlapType;

    if (isBefore(eventEnd, proposedStart) || eventEnd.getTime() === proposedStart.getTime()) {
      overlapType = OverlapType.BEFORE;
    } else if (isBefore(proposedEnd, eventStart) || proposedEnd.getTime() === eventStart.getTime()) {
      overlapType = OverlapType.AFTER;
    } else {
      overlapType = OverlapType.DURING;
    }

    conflicts.push({
      conflictingEvent: event,
      memberName: memberNameMap[event.familyMemberId] || 'Unknown',
      overlapType,
    });
  }

  const priority = { [OverlapType.DURING]: 0, [OverlapType.BEFORE]: 1, [OverlapType.AFTER]: 2 };
  conflicts.sort((a, b) => priority[a.overlapType] - priority[b.overlapType]);
  return conflicts;
}
