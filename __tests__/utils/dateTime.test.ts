import {
  formatEventTime,
  formatDate,
  formatFullDate,
  isSameDay,
  getWeekDates,
  getMonthDates,
  addHours,
  subtractHours,
  isWithinWindow,
  getConflictWindow,
  toISODate,
} from '../../src/utils/dateTime';

describe('formatEventTime', () => {
  it('formats start and end time', () => {
    const result = formatEventTime('2026-03-01T09:00:00', '2026-03-01T10:30:00');
    expect(result).toContain('9:00');
    expect(result).toContain('10:30');
    expect(result).toContain('-');
  });
});

describe('formatDate', () => {
  it('formats date in short format', () => {
    const result = formatDate('2026-03-01');
    expect(result).toContain('Mar');
    expect(result).toContain('1');
  });
});

describe('formatFullDate', () => {
  it('formats date with day of week', () => {
    const result = formatFullDate('2026-03-01');
    expect(result).toContain('March');
    expect(result).toContain('2026');
  });
});

describe('isSameDay', () => {
  it('returns true for same day', () => {
    expect(isSameDay('2026-03-01', '2026-03-01')).toBe(true);
  });

  it('returns false for different days', () => {
    expect(isSameDay('2026-03-01', '2026-03-02')).toBe(false);
  });
});

describe('getWeekDates', () => {
  it('returns 7 dates', () => {
    const dates = getWeekDates('2026-03-04');
    expect(dates).toHaveLength(7);
  });

  it('starts on Sunday', () => {
    const dates = getWeekDates('2026-03-04');
    const firstDate = new Date(dates[0]);
    expect(firstDate.getDay()).toBe(0);
  });
});

describe('getMonthDates', () => {
  it('returns correct number of days for March 2026', () => {
    const dates = getMonthDates('2026-03-15');
    expect(dates).toHaveLength(31);
  });

  it('returns 28 days for Feb 2026 (non-leap)', () => {
    const dates = getMonthDates('2026-02-15');
    expect(dates).toHaveLength(28);
  });
});

describe('addHours / subtractHours', () => {
  it('adds hours correctly', () => {
    const result = addHours('2026-03-01T09:00:00.000Z', 2);
    expect(result).toContain('11:00');
  });

  it('subtracts hours correctly', () => {
    const result = subtractHours('2026-03-01T09:00:00.000Z', 1);
    expect(result).toContain('08:00');
  });
});

describe('isWithinWindow', () => {
  it('returns true for overlapping intervals', () => {
    expect(
      isWithinWindow('2026-03-01T09:00:00', '2026-03-01T10:00:00', '2026-03-01T08:00:00', '2026-03-01T11:00:00'),
    ).toBe(true);
  });

  it('returns false for non-overlapping intervals', () => {
    expect(
      isWithinWindow('2026-03-01T09:00:00', '2026-03-01T10:00:00', '2026-03-01T11:00:00', '2026-03-01T12:00:00'),
    ).toBe(false);
  });
});

describe('getConflictWindow', () => {
  it('expands window by 1 hour each direction', () => {
    const { windowStart, windowEnd } = getConflictWindow(
      '2026-03-01T10:00:00.000Z',
      '2026-03-01T11:00:00.000Z',
    );
    expect(windowStart).toContain('09:00');
    expect(windowEnd).toContain('12:00');
  });
});

describe('toISODate', () => {
  it('formats Date to yyyy-MM-dd', () => {
    expect(toISODate(new Date(2026, 2, 1))).toBe('2026-03-01');
  });
});
