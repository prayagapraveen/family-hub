import type { ChoreCompletion, RewardRedemption } from '../types/chore';
import { weekKey, monthKey } from './spendingInsights';

// Pure leaderboard + points math over the immutable completion log. Windowing
// is just a filter on the snapshotted weekKey/monthKey — no server "reset".

export interface LeaderRow {
  memberId: string;
  points: number;
  completions: number;
  rank: number; // 1-based, ties share a rank
}

export type LeaderWindow = 'week' | 'month' | 'lifetime';

export function filterByWindow(
  completions: ChoreCompletion[],
  window: LeaderWindow,
  todayIso: string,
): ChoreCompletion[] {
  if (window === 'lifetime') return completions;
  if (window === 'week') {
    const wk = weekKey(todayIso);
    return completions.filter((c) => c.weekKey === wk);
  }
  const mk = monthKey(todayIso);
  return completions.filter((c) => c.monthKey === mk);
}

export function pointsByMember(completions: ChoreCompletion[]): Map<string, { points: number; completions: number }> {
  const map = new Map<string, { points: number; completions: number }>();
  for (const c of completions) {
    const cur = map.get(c.memberId) ?? { points: 0, completions: 0 };
    cur.points += c.points;
    cur.completions += 1;
    map.set(c.memberId, cur);
  }
  return map;
}

/** Ranked descending by points; ties share a rank. Members with 0 completions are omitted. */
export function buildLeaderboard(completions: ChoreCompletion[]): LeaderRow[] {
  const rows = [...pointsByMember(completions).entries()]
    .map(([memberId, v]) => ({ memberId, points: v.points, completions: v.completions, rank: 0 }))
    .sort((a, b) => b.points - a.points || b.completions - a.completions);
  let lastPoints: number | null = null;
  let lastRank = 0;
  rows.forEach((row, i) => {
    if (row.points === lastPoints) {
      row.rank = lastRank;
    } else {
      row.rank = i + 1;
      lastRank = row.rank;
      lastPoints = row.points;
    }
  });
  return rows;
}

/** Lifetime points earned by a member (never reduced by redemptions). */
export function lifetimePoints(completions: ChoreCompletion[], memberId: string): number {
  return completions.reduce((s, c) => (c.memberId === memberId ? s + c.points : s), 0);
}

/** Spendable wallet = lifetime earned − total redeemed. Separate from rank/level. */
export function spendableBalance(
  completions: ChoreCompletion[],
  redemptions: RewardRedemption[],
  memberId: string,
): number {
  const earned = lifetimePoints(completions, memberId);
  const spent = redemptions.reduce((s, r) => (r.memberId === memberId ? s + r.cost : s), 0);
  return earned - spent;
}
