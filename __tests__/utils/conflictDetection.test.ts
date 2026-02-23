import { detectConflicts } from '../../src/utils/conflictDetection';
import { EventStatus, OverlapType } from '../../src/types/event';
import type { FamilyEvent } from '../../src/types/event';

function makeEvent(overrides: Partial<FamilyEvent> = {}): FamilyEvent {
  return {
    id: 'evt-1',
    userId: 'user-1',
    familyMemberId: 'member-2',
    title: 'Existing Event',
    startTime: '2026-03-01T10:00:00.000Z',
    endTime: '2026-03-01T11:00:00.000Z',
    status: EventStatus.ACTIVE,
    recurrence: { type: 'none' as any, interval: 1 },
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

const memberNameMap = { 'member-1': 'Alice', 'member-2': 'Bob', 'member-3': 'Charlie' };

describe('detectConflicts', () => {
  it('returns empty array when no conflicts', () => {
    const proposed = { startTime: '2026-03-01T14:00:00.000Z', endTime: '2026-03-01T15:00:00.000Z', familyMemberId: 'member-1' };
    const events = [makeEvent({ startTime: '2026-03-01T08:00:00.000Z', endTime: '2026-03-01T09:00:00.000Z' })];
    expect(detectConflicts(proposed, events, memberNameMap)).toHaveLength(0);
  });

  it('detects DURING overlap', () => {
    const proposed = { startTime: '2026-03-01T10:00:00.000Z', endTime: '2026-03-01T11:00:00.000Z', familyMemberId: 'member-1' };
    const events = [makeEvent({ startTime: '2026-03-01T10:30:00.000Z', endTime: '2026-03-01T11:30:00.000Z' })];
    const conflicts = detectConflicts(proposed, events, memberNameMap);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].overlapType).toBe(OverlapType.DURING);
    expect(conflicts[0].memberName).toBe('Bob');
  });

  it('detects BEFORE overlap (within 1hr window)', () => {
    const proposed = { startTime: '2026-03-01T12:00:00.000Z', endTime: '2026-03-01T13:00:00.000Z', familyMemberId: 'member-1' };
    const events = [makeEvent({ startTime: '2026-03-01T10:30:00.000Z', endTime: '2026-03-01T11:30:00.000Z' })];
    const conflicts = detectConflicts(proposed, events, memberNameMap);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].overlapType).toBe(OverlapType.BEFORE);
  });

  it('detects AFTER overlap (within 1hr window)', () => {
    const proposed = { startTime: '2026-03-01T09:00:00.000Z', endTime: '2026-03-01T09:30:00.000Z', familyMemberId: 'member-1' };
    const events = [makeEvent({ startTime: '2026-03-01T10:00:00.000Z', endTime: '2026-03-01T11:00:00.000Z' })];
    const conflicts = detectConflicts(proposed, events, memberNameMap);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].overlapType).toBe(OverlapType.AFTER);
  });

  it('skips events from the same family member', () => {
    const proposed = { startTime: '2026-03-01T10:00:00.000Z', endTime: '2026-03-01T11:00:00.000Z', familyMemberId: 'member-2' };
    const events = [makeEvent({ familyMemberId: 'member-2' })];
    expect(detectConflicts(proposed, events, memberNameMap)).toHaveLength(0);
  });

  it('skips cancelled events', () => {
    const proposed = { startTime: '2026-03-01T10:00:00.000Z', endTime: '2026-03-01T11:00:00.000Z', familyMemberId: 'member-1' };
    const events = [makeEvent({ status: EventStatus.CANCELLED })];
    expect(detectConflicts(proposed, events, memberNameMap)).toHaveLength(0);
  });

  it('sorts DURING before BEFORE before AFTER', () => {
    const proposed = { startTime: '2026-03-01T10:00:00.000Z', endTime: '2026-03-01T11:00:00.000Z', familyMemberId: 'member-1' };
    const events = [
      makeEvent({ id: 'after', familyMemberId: 'member-2', startTime: '2026-03-01T11:15:00.000Z', endTime: '2026-03-01T11:45:00.000Z' }),
      makeEvent({ id: 'during', familyMemberId: 'member-3', startTime: '2026-03-01T10:15:00.000Z', endTime: '2026-03-01T10:45:00.000Z' }),
      makeEvent({ id: 'before', familyMemberId: 'member-2', startTime: '2026-03-01T08:30:00.000Z', endTime: '2026-03-01T09:30:00.000Z' }),
    ];
    const conflicts = detectConflicts(proposed, events, memberNameMap);
    expect(conflicts).toHaveLength(3);
    expect(conflicts[0].overlapType).toBe(OverlapType.DURING);
    expect(conflicts[1].overlapType).toBe(OverlapType.BEFORE);
    expect(conflicts[2].overlapType).toBe(OverlapType.AFTER);
  });

  it('uses "Unknown" for unmapped member names', () => {
    const proposed = { startTime: '2026-03-01T10:00:00.000Z', endTime: '2026-03-01T11:00:00.000Z', familyMemberId: 'member-1' };
    const events = [makeEvent({ familyMemberId: 'member-unknown' })];
    const conflicts = detectConflicts(proposed, events, memberNameMap);
    expect(conflicts[0].memberName).toBe('Unknown');
  });
});
