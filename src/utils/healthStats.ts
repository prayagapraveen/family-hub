import type { HealthEntry, StepEntry, ShareHealth, SharedHealthSnapshot } from '../types/health';

// Pure stats for the health tracker — windowing, min/max/trend, weekly step
// totals, and chart scaling. No IO.

export type HealthWindow = 'week' | 'month';

function cutoffIso(window: HealthWindow, todayIso: string): string {
  const d = new Date(`${todayIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - (window === 'week' ? 7 : 30));
  return d.toISOString();
}

/** Entries of a metric within the window, oldest → newest. */
export function entriesInWindow(entries: HealthEntry[], window: HealthWindow, todayIso: string): HealthEntry[] {
  const cutoff = cutoffIso(window, todayIso);
  return entries
    .filter((e) => e.at >= cutoff)
    .slice()
    .sort((a, b) => a.at.localeCompare(b.at));
}

export interface TrendStats {
  count: number;
  min: number | null;
  max: number | null;
  first: number | null;
  last: number | null;
  delta: number | null; // last - first
  direction: 'up' | 'down' | 'same' | null;
}

/** Min/max/first/last/trend over a set of readings (by `value`). */
export function trendStats(entries: HealthEntry[]): TrendStats {
  if (entries.length === 0) {
    return { count: 0, min: null, max: null, first: null, last: null, delta: null, direction: null };
  }
  const sorted = entries.slice().sort((a, b) => a.at.localeCompare(b.at));
  const values = sorted.map((e) => e.value);
  const first = values[0];
  const last = values[values.length - 1];
  const delta = Math.round((last - first) * 100) / 100;
  return {
    count: entries.length,
    min: Math.min(...values),
    max: Math.max(...values),
    first,
    last,
    delta,
    direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'same',
  };
}

/** Scale a value to 0..1 within [min,max] for a bar height. Flat range → 0.5. */
export function scale01(value: number, min: number, max: number): number {
  if (max <= min) return 0.5;
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

// ---- Steps ----

export const stepDocId = (memberId: string, date: string): string => `${memberId}_${date}`;

/** The last 7 calendar days (oldest → newest) as yyyy-MM-dd. */
export function lastSevenDays(todayIso: string): string[] {
  const out: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(`${todayIso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

/** A member's step count for a given day (0 if none). */
export function stepsForDay(steps: StepEntry[], memberId: string, date: string): number {
  const e = steps.find((s) => s.memberId === memberId && s.date === date);
  return e ? e.count : 0;
}

/** A member's total steps over the last 7 days. */
export function weeklySteps(steps: StepEntry[], memberId: string, todayIso: string): number {
  const days = new Set(lastSevenDays(todayIso));
  return steps.reduce((sum, s) => (s.memberId === memberId && days.has(s.date) ? sum + s.count : sum), 0);
}

// ---- Sharing snapshot ----

const latestOf = (entries: HealthEntry[], type: HealthEntry['metricType']): HealthEntry | null => {
  const ofType = entries.filter((e) => e.metricType === type).sort((a, b) => b.at.localeCompare(a.at));
  return ofType[0] ?? null;
};

/**
 * Build the shared snapshot from the owner's entries + their sharing prefs.
 * Includes only metric types the user has enabled. Pure (no updatedAt — the
 * service stamps that). Returns null when nothing is shared / no data.
 */
export function buildSharedSnapshot(
  entries: HealthEntry[],
  share: ShareHealth,
  ownerUid: string,
): Omit<SharedHealthSnapshot, 'updatedAt'> | null {
  const snap: Omit<SharedHealthSnapshot, 'updatedAt'> = { ownerUid };
  let any = false;
  if (share.weight) {
    const w = latestOf(entries, 'weight');
    if (w) {
      const series = entries
        .filter((e) => e.metricType === 'weight')
        .sort((a, b) => a.at.localeCompare(b.at))
        .slice(-10)
        .map((e) => ({ value: e.value, at: e.at }));
      snap.weight = { value: w.value, at: w.at, series };
      any = true;
    }
  }
  if (share.bp) {
    const b = latestOf(entries, 'bp');
    if (b) {
      snap.bp = { systolic: b.value, diastolic: b.valueSecondary ?? 0, at: b.at };
      any = true;
    }
  }
  if (share.sugar) {
    const s = latestOf(entries, 'sugar');
    if (s) {
      snap.sugar = { value: s.value, at: s.at };
      any = true;
    }
  }
  return any ? snap : null;
}
