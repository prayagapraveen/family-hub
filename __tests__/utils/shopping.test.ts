import { filterAndSortItems, shouldAutoPromote } from '../../src/utils/shopping';
import type { ShoppingItem } from '../../src/types/shopping';

const makeItem = (over: Partial<ShoppingItem>): ShoppingItem => ({
  id: over.id ?? 'id',
  familyId: 'fam',
  title: over.title ?? 'Item',
  quantity: null,
  unit: null,
  shopId: over.shopId ?? null,
  neededBy: null,
  notes: null,
  addedBy: 'uid',
  purchased: over.purchased ?? false,
  purchasedAt: over.purchasedAt ?? null,
  purchasedBy: null,
  archivedAt: null,
  createdAt: '',
  updatedAt: '',
  ...over,
});

describe('filterAndSortItems', () => {
  it('puts unpurchased before purchased', () => {
    const items = [
      makeItem({ id: 'a', title: 'Apples', purchased: true, purchasedAt: '2026-06-01T00:00:00Z' }),
      makeItem({ id: 'b', title: 'Bread', purchased: false }),
    ];
    const result = filterAndSortItems(items, null);
    expect(result.map((i) => i.id)).toEqual(['b', 'a']);
  });

  it('sorts unpurchased alphabetically by title', () => {
    const items = [
      makeItem({ id: 'c', title: 'Cherries' }),
      makeItem({ id: 'a', title: 'Apples' }),
      makeItem({ id: 'b', title: 'Bananas' }),
    ];
    const result = filterAndSortItems(items, null);
    expect(result.map((i) => i.title)).toEqual(['Apples', 'Bananas', 'Cherries']);
  });

  it('sorts purchased items most-recent first', () => {
    const items = [
      makeItem({ id: 'old', title: 'Old', purchased: true, purchasedAt: '2026-06-01T00:00:00Z' }),
      makeItem({ id: 'new', title: 'New', purchased: true, purchasedAt: '2026-06-05T00:00:00Z' }),
    ];
    const result = filterAndSortItems(items, null);
    expect(result.map((i) => i.id)).toEqual(['new', 'old']);
  });

  it('filters by active shop when set', () => {
    const items = [
      makeItem({ id: 'coop1', title: 'Milk', shopId: 'coop' }),
      makeItem({ id: 'ikea1', title: 'Lamp', shopId: 'ikea' }),
      makeItem({ id: 'untagged', title: 'Eggs', shopId: null }),
    ];
    const result = filterAndSortItems(items, 'coop');
    expect(result.map((i) => i.id)).toEqual(['coop1']);
  });

  it('includes every item (tagged and untagged) under "All"', () => {
    const items = [
      makeItem({ id: 'tagged', title: 'Milk', shopId: 'coop' }),
      makeItem({ id: 'untagged', title: 'Eggs', shopId: null }),
    ];
    expect(filterAndSortItems(items, null)).toHaveLength(2);
  });

  it('does not mutate the input array', () => {
    const items = [makeItem({ id: 'b', title: 'B' }), makeItem({ id: 'a', title: 'A' })];
    const snapshot = items.map((i) => i.id);
    filterAndSortItems(items, null);
    expect(items.map((i) => i.id)).toEqual(snapshot);
  });
});

describe('shouldAutoPromote', () => {
  const THRESHOLD = 3;

  it('promotes exactly on the threshold use', () => {
    expect(shouldAutoPromote(THRESHOLD, undefined, false)).toBe(true);
  });

  it('does not promote before the threshold', () => {
    expect(shouldAutoPromote(THRESHOLD - 1, undefined, false)).toBe(false);
  });

  it('does not re-promote after the threshold (fires once)', () => {
    expect(shouldAutoPromote(THRESHOLD + 1, undefined, false)).toBe(false);
  });

  it('does not promote a suppressed title', () => {
    expect(shouldAutoPromote(THRESHOLD, true, false)).toBe(false);
  });

  it('does not promote when a preset already exists', () => {
    expect(shouldAutoPromote(THRESHOLD, undefined, true)).toBe(false);
  });
});
