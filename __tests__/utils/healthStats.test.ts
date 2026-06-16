import { entriesInWindow, trendStats, scale01, stepDocId, lastSevenDays, weeklySteps, stepsForDay, buildSharedSnapshot } from '../../src/utils/healthStats';
import type { HealthEntry, StepEntry } from '../../src/types/health';

const wEntry = (value: number, at: string): HealthEntry => ({
  id: at, metricType: 'weight', value, valueSecondary: null, unit: 'kg', at, source: 'manual',
  createdBy: null, updatedBy: null, createdAt: at, updatedAt: at,
});

describe('entriesInWindow', () => {
  const entries = [wEntry(70, '2026-05-20T08:00:00Z'), wEntry(71, '2026-06-09T08:00:00Z'), wEntry(72, '2026-06-13T08:00:00Z')];
  it('keeps only this week, oldest first', () => {
    const r = entriesInWindow(entries, 'week', '2026-06-14');
    expect(r.map((e) => e.value)).toEqual([71, 72]);
  });
  it('month window includes the older one', () => {
    expect(entriesInWindow(entries, 'month', '2026-06-14')).toHaveLength(3);
  });
});

describe('trendStats', () => {
  it('computes min/max/first/last/trend', () => {
    const s = trendStats([wEntry(72, '2026-06-10T08:00:00Z'), wEntry(70, '2026-06-13T08:00:00Z')]);
    expect(s).toMatchObject({ count: 2, min: 70, max: 72, first: 72, last: 70, delta: -2, direction: 'down' });
  });
  it('is empty-safe', () => {
    expect(trendStats([])).toMatchObject({ count: 0, min: null, direction: null });
  });
});

describe('scale01', () => {
  it('scales within range and clamps', () => {
    expect(scale01(75, 70, 80)).toBeCloseTo(0.5, 5);
    expect(scale01(70, 70, 80)).toBe(0);
    expect(scale01(80, 70, 80)).toBe(1);
    expect(scale01(72, 72, 72)).toBe(0.5); // flat range
  });
});

describe('steps', () => {
  const steps: StepEntry[] = [
    { id: 'm1_2026-06-14', memberId: 'm1', date: '2026-06-14', count: 8000, source: 'manual' },
    { id: 'm1_2026-06-13', memberId: 'm1', date: '2026-06-13', count: 5000, source: 'manual' },
    { id: 'm2_2026-06-14', memberId: 'm2', date: '2026-06-14', count: 9000, source: 'manual' },
    { id: 'm1_2026-05-01', memberId: 'm1', date: '2026-05-01', count: 9999, source: 'manual' }, // outside week
  ];
  it('builds a stable per-day doc id', () => {
    expect(stepDocId('m1', '2026-06-14')).toBe('m1_2026-06-14');
  });
  it('returns 7 days oldest→newest', () => {
    const days = lastSevenDays('2026-06-14');
    expect(days).toHaveLength(7);
    expect(days[6]).toBe('2026-06-14');
    expect(days[0]).toBe('2026-06-08');
  });
  it('day lookup and weekly total (excludes older days)', () => {
    expect(stepsForDay(steps, 'm1', '2026-06-14')).toBe(8000);
    expect(weeklySteps(steps, 'm1', '2026-06-14')).toBe(13000);
    expect(weeklySteps(steps, 'm2', '2026-06-14')).toBe(9000);
  });
});

describe('buildSharedSnapshot', () => {
  const e = (metricType: any, value: number, at: string, valueSecondary: number | null = null): HealthEntry => ({
    id: at, metricType, value, valueSecondary, unit: '', at, source: 'manual', createdBy: null, updatedBy: null, createdAt: at, updatedAt: at,
  });
  const entries = [e('weight', 72, '2026-06-10T08:00:00Z'), e('weight', 71, '2026-06-13T08:00:00Z'), e('bp', 120, '2026-06-13T08:00:00Z', 80), e('sugar', 95, '2026-06-12T08:00:00Z')];

  it('includes only shared metric types, latest value', () => {
    const snap = buildSharedSnapshot(entries, { weight: true, bp: false, sugar: false }, 'u1');
    expect(snap?.weight?.value).toBe(71); // latest
    expect(snap?.bp).toBeUndefined();
    expect(snap?.sugar).toBeUndefined();
  });

  it('captures both BP values when shared', () => {
    const snap = buildSharedSnapshot(entries, { weight: false, bp: true, sugar: false }, 'u1');
    expect(snap?.bp).toMatchObject({ systolic: 120, diastolic: 80 });
  });

  it('returns null when nothing shared or no data', () => {
    expect(buildSharedSnapshot(entries, { weight: false, bp: false, sugar: false }, 'u1')).toBeNull();
    expect(buildSharedSnapshot([], { weight: true, bp: true, sugar: true }, 'u1')).toBeNull();
  });
});
