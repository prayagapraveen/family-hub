import type { Wish, WishCategory, WishStatus, WishPriority } from '../types/wish';

// Pure helpers for the wishlist — voting math and filter/sort. No IO.

export const voteCount = (w: Pick<Wish, 'votes'>): number => Object.keys(w.votes || {}).length;
export const hasVoted = (w: Pick<Wish, 'votes'>, uid: string): boolean => Boolean(w.votes?.[uid]);

/** Return a new votes map with this uid's vote toggled. */
export function toggleVoteMap(votes: Record<string, true>, uid: string): Record<string, true> {
  const next = { ...(votes || {}) };
  if (next[uid]) delete next[uid];
  else next[uid] = true;
  return next;
}

const PRIORITY_RANK: Record<WishPriority, number> = { high: 0, medium: 1, low: 2 };

export type WishSort = 'priority' | 'added' | 'due';

export interface WishFilter {
  memberId?: string | null; // null/undefined = any
  category?: WishCategory | null;
  status?: WishStatus | null;
  hideClosed?: boolean; // hide done + dropped (default behaviour)
}

/** Filter + sort a wish list. Pure; client-side over the synced wishes. */
export function filterAndSortWishes(wishes: Wish[], filter: WishFilter, sort: WishSort): Wish[] {
  const filtered = wishes.filter((w) => {
    if (filter.memberId && w.memberId !== filter.memberId) return false;
    if (filter.category && w.category !== filter.category) return false;
    if (filter.status) {
      if (w.status !== filter.status) return false;
    } else if (filter.hideClosed && (w.status === 'done' || w.status === 'dropped')) {
      return false;
    }
    return true;
  });

  const byAdded = (a: Wish, b: Wish) => (b.createdAt || '').localeCompare(a.createdAt || '');
  filtered.sort((a, b) => {
    if (sort === 'priority') {
      const ra = a.priority ? PRIORITY_RANK[a.priority] : 3;
      const rb = b.priority ? PRIORITY_RANK[b.priority] : 3;
      return ra - rb || byAdded(a, b);
    }
    if (sort === 'due') {
      // Wishes with a due date first (ascending), then undated by recency.
      if (a.dateNeeded && b.dateNeeded) return a.dateNeeded.localeCompare(b.dateNeeded) || byAdded(a, b);
      if (a.dateNeeded) return -1;
      if (b.dateNeeded) return 1;
      return byAdded(a, b);
    }
    return byAdded(a, b); // 'added'
  });
  return filtered;
}
