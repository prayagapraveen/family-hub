import type { ShoppingItem } from '../types/shopping';
import { AUTO_PROMOTE_THRESHOLD } from './constants';

/**
 * Filters shopping items to the active shop (null === "All") and sorts them:
 * unpurchased first (alphabetical by title), then purchased (most recent
 * `purchasedAt` first). Pure — safe to unit-test and to call from selectors.
 */
export function filterAndSortItems(
  items: ShoppingItem[],
  activeShopId: string | null,
): ShoppingItem[] {
  const filtered = activeShopId ? items.filter((i) => i.shopId === activeShopId) : items;
  return [...filtered].sort((a, b) => {
    if (a.purchased !== b.purchased) return a.purchased ? 1 : -1;
    if (!a.purchased) return a.title.localeCompare(b.title);
    return (b.purchasedAt ?? '').localeCompare(a.purchasedAt ?? '');
  });
}

/**
 * Whether a title's latest usage should auto-promote to a preset. Promotes
 * exactly once, on the use that lands on the threshold, when the title is not
 * suppressed and no preset with the same normalized name already exists.
 */
export function shouldAutoPromote(
  useCount: number,
  suppressed: boolean | undefined,
  hasDuplicate: boolean,
  threshold: number = AUTO_PROMOTE_THRESHOLD,
): boolean {
  if (useCount !== threshold) return false;
  if (suppressed) return false;
  if (hasDuplicate) return false;
  return true;
}
