import type { ChoreCompletion, ChoreCategory } from '../types/chore';
import { CHORE_CATEGORIES } from '../types/chore';

// Pure fairness math: who carries how much, overall and per category. The views
// built on this are descriptive, never accusatory — the app surfaces, it does
// not adjudicate.

export interface MemberFairness {
  memberId: string;
  total: number; // points
  byCategory: Record<ChoreCategory, number>;
}

const emptyByCategory = (): Record<ChoreCategory, number> =>
  CHORE_CATEGORIES.reduce((acc, c) => ({ ...acc, [c]: 0 }), {} as Record<ChoreCategory, number>);

export function fairnessByMember(completions: ChoreCompletion[]): MemberFairness[] {
  const map = new Map<string, MemberFairness>();
  for (const c of completions) {
    const f = map.get(c.memberId) ?? { memberId: c.memberId, total: 0, byCategory: emptyByCategory() };
    f.total += c.points;
    f.byCategory[c.category] += c.points;
    map.set(c.memberId, f);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

/** A member's share (0..1) of all points in a category. 0 when the category is empty. */
export function categorySharePct(
  completions: ChoreCompletion[],
  memberId: string,
  category: ChoreCategory,
): number {
  let mine = 0;
  let total = 0;
  for (const c of completions) {
    if (c.category !== category) continue;
    total += c.points;
    if (c.memberId === memberId) mine += c.points;
  }
  return total === 0 ? 0 : mine / total;
}

export interface ImbalanceResult {
  imbalanced: boolean;
  topMemberId: string | null;
  topShare: number; // 0..1
}

/**
 * Flag when one member carries a disproportionate share of the window's points.
 * Requires ≥2 active members and a non-trivial amount of logged work so a single
 * early completion doesn't trip it.
 */
export function detectImbalance(
  completions: ChoreCompletion[],
  activeMemberCount: number,
  threshold = 0.65,
  minPoints = 20,
): ImbalanceResult {
  const total = completions.reduce((s, c) => s + c.points, 0);
  if (activeMemberCount < 2 || total < minPoints) {
    return { imbalanced: false, topMemberId: null, topShare: 0 };
  }
  const ranked = fairnessByMember(completions);
  const top = ranked[0];
  if (!top) return { imbalanced: false, topMemberId: null, topShare: 0 };
  const share = top.total / total;
  return { imbalanced: share > threshold, topMemberId: top.memberId, topShare: share };
}
