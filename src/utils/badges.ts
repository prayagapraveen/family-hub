import type { ChoreCompletion, ChoreCategory } from '../types/chore';
import { lifetimePoints } from './leaderboard';

// A deliberately small badge set (spec: avoid clutter / "too many badges").
// Rules are derived on the fly from a member's completion history — no stored
// badge state. Defined by category/type counts (not chore names) so they're
// i18n-safe.

export interface BadgeDef {
  key: string;
  nameKey: string; // i18n key
  emoji: string;
  earned: (memberCompletions: ChoreCompletion[]) => boolean;
}

const countCategory = (cs: ChoreCompletion[], category: ChoreCategory) =>
  cs.filter((c) => c.category === category).length;

export const BADGES: BadgeDef[] = [
  { key: 'cleanCrew', nameKey: 'badges.cleanCrew', emoji: '🧽', earned: (cs) => countCategory(cs, 'cleaning') >= 20 },
  { key: 'chef', nameKey: 'badges.chef', emoji: '🍳', earned: (cs) => countCategory(cs, 'cooking') >= 15 },
  { key: 'errandRunner', nameKey: 'badges.errandRunner', emoji: '🛍️', earned: (cs) => countCategory(cs, 'errands') >= 15 },
  { key: 'invisibleChampion', nameKey: 'badges.invisibleChampion', emoji: '🧠', earned: (cs) => countCategory(cs, 'mental') >= 10 },
  {
    key: 'allRounder',
    nameKey: 'badges.allRounder',
    emoji: '⭐',
    earned: (cs) => (['cleaning', 'cooking', 'errands', 'mental'] as ChoreCategory[]).every((c) => countCategory(cs, c) >= 1),
  },
  { key: 'centurion', nameKey: 'badges.centurion', emoji: '💯', earned: (cs) => cs.reduce((s, c) => s + c.points, 0) >= 100 },
];

/** Keys of badges a member has earned, from all their completions. */
export function badgesForMember(allCompletions: ChoreCompletion[], memberId: string): string[] {
  const mine = allCompletions.filter((c) => c.memberId === memberId);
  return BADGES.filter((b) => b.earned(mine)).map((b) => b.key);
}

// Re-export for callers building a profile summary.
export { lifetimePoints };
