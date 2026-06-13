// Level progression from lifetime points. Thresholds widen as you climb so
// early wins come fast (motivation) and later levels feel earned. Pure.

// Cumulative point thresholds at which each level STARTS (index 0 = level 1).
export const LEVEL_THRESHOLDS = [0, 50, 150, 300, 500, 800, 1200, 1800, 2600];

export interface LevelProgress {
  level: number; // 1-based
  current: number; // lifetime points
  floor: number; // points where this level started
  next: number | null; // points needed for next level (null at max)
  intoLevel: number; // points earned within the current level
  span: number | null; // size of the current level band (null at max)
  fraction: number; // 0..1 progress toward next level (1 at max)
}

export function levelForPoints(points: number): number {
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (points >= LEVEL_THRESHOLDS[i]) level = i + 1;
  }
  return level;
}

export function progressToNext(points: number): LevelProgress {
  const p = Math.max(0, points);
  const level = levelForPoints(p);
  const floor = LEVEL_THRESHOLDS[level - 1] ?? 0;
  const next = LEVEL_THRESHOLDS[level] ?? null; // null = max level reached
  const intoLevel = p - floor;
  const span = next != null ? next - floor : null;
  const fraction = span ? Math.min(1, intoLevel / span) : 1;
  return { level, current: p, floor, next, intoLevel, span, fraction };
}
