import { ATTENDEE_ALL, ATTENDEE_SELF } from './constants';
import { FamilyMember } from '../types/family';
import { colors } from '../theme/colors';

export interface ResolvedAttendee {
  id: string;
  name: string;
  emoji?: string;
  color: string;
}

export function resolveAttendee(
  attendeeId: string | undefined | null,
  members: FamilyMember[],
  selfDisplayName?: string | null,
  nameSnapshot?: string | null,
): ResolvedAttendee {
  if (attendeeId === ATTENDEE_SELF) {
    return {
      id: ATTENDEE_SELF,
      name: selfDisplayName?.trim() || 'Me',
      emoji: '🙋',
      color: colors.primary,
    };
  }
  if (attendeeId === ATTENDEE_ALL) {
    return {
      id: ATTENDEE_ALL,
      name: 'Everyone',
      emoji: '👪',
      color: colors.secondary,
    };
  }
  if (!attendeeId) {
    return { id: '', name: 'Someone', color: colors.primary };
  }
  const member = members.find((m) => m.id === attendeeId);
  if (member) {
    return {
      id: member.id,
      name: member.name,
      emoji: member.emoji,
      color: member.avatarColor,
    };
  }
  // Member not found in current family — they were removed. Prefer the snapshot
  // captured at write time over a generic placeholder.
  const snap = nameSnapshot?.trim();
  if (snap) {
    return { id: attendeeId, name: `${snap} (removed)`, color: colors.textMuted };
  }
  return { id: attendeeId, name: 'Removed member', color: colors.textMuted };
}
