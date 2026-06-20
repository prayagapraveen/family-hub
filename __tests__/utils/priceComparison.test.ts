import {
  quarterOf,
  toCanonical,
  buildComparison,
  availableSelections,
  type ComparisonFilters,
} from '../../src/utils/priceComparison';
import type { Bill, BillItem, ProductTier } from '../../src/types/bill';
import type { QuantityUnit } from '../../src/types/shopping';

let billSeq = 0;
const bill = (store: string, date: string, items: BillItem[], currency = 'CHF'): Bill => ({
  id: `b${billSeq++}`,
  familyId: 'f1',
  shopId: null,
  storeName: store,
  purchasedAt: date,
  total: items.reduce((s, i) => s + (i.price ?? 0), 0),
  currency,
  items,
  addedBy: null,
  createdAt: date,
  updatedAt: date,
});

const item = (
  name: string,
  quantity: number | null,
  unit: QuantityUnit | null,
  price: number | null,
  tier?: ProductTier | null,
): BillItem => ({ name, normalizedName: name.toLowerCase(), quantity, unit, price, tier });

const milkFilter = (over: Partial<ComparisonFilters> = {}): ComparisonFilters => ({
  item: 'milk',
  category: 'dairy',
  tier: 'standard',
  year: 2026,
  quarter: 2,
  ...over,
});

describe('quarterOf', () => {
  it('buckets months into quarters', () => {
    expect(quarterOf('2026-01-15')).toEqual({ year: 2026, quarter: 1 });
    expect(quarterOf('2026-05-06')).toEqual({ year: 2026, quarter: 2 });
    expect(quarterOf('2026-09-30')).toEqual({ year: 2026, quarter: 3 });
    expect(quarterOf('2026-12-01')).toEqual({ year: 2026, quarter: 4 });
  });
  it('returns null for bad input', () => {
    expect(quarterOf('')).toBeNull();
    expect(quarterOf('2026-13-01')).toBeNull();
  });
});

describe('toCanonical', () => {
  it('normalises mass and volume to base units', () => {
    expect(toCanonical(500, 'g')).toEqual({ quantity: 0.5, dimension: 'kg' });
    expect(toCanonical(1, 'kg')).toEqual({ quantity: 1, dimension: 'kg' });
    expect(toCanonical(750, 'ml')).toEqual({ quantity: 0.75, dimension: 'L' });
    expect(toCanonical(2, 'L')).toEqual({ quantity: 2, dimension: 'L' });
    expect(toCanonical(3, 'pcs')).toEqual({ quantity: 3, dimension: 'pcs' });
    expect(toCanonical(1, 'pack')).toEqual({ quantity: 1, dimension: 'pack' });
  });
});

describe('buildComparison', () => {
  it('compares the same item/tier/quarter across stores and marks lowest/highest', () => {
    const bills = [
      bill('Coop', '2026-05-06', [item('Vollmilch', 1, 'L', 1.9)]),
      bill('Migros', '2026-05-18', [item('Milch', 1, 'L', 1.8)]),
      bill('Lidl', '2026-06-02', [item('Milk', 1, 'L', 1.75)]),
    ];
    const g = buildComparison(bills, milkFilter());
    expect(g.unitDimension).toBe('L');
    expect(g.rows).toHaveLength(3);
    expect(g.sufficient).toBe(true);
    expect(g.lowest).toMatchObject({ store: 'Lidl', pricePerUnit: 1.75 });
    expect(g.highest).toMatchObject({ store: 'Coop', pricePerUnit: 1.9 });
  });

  it('normalises g↔kg before comparing (price per kg)', () => {
    const bills = [
      bill('Coop', '2026-04-10', [item('Käse', 500, 'g', 4.0)]), // 8.00/kg
      bill('Migros', '2026-04-12', [item('Käse', 1, 'kg', 7.0)]), // 7.00/kg
    ];
    const g = buildComparison(bills, { ...milkFilter(), item: 'cheese', category: 'dairy', quarter: 2 });
    expect(g.unitDimension).toBe('kg');
    expect(g.lowest).toMatchObject({ store: 'Migros', pricePerUnit: 7.0 });
    expect(g.highest).toMatchObject({ store: 'Coop', pricePerUnit: 8.0 });
  });

  it('never blends different tiers', () => {
    const bills = [
      bill('Coop', '2026-05-06', [item('Bio Milch', 1, 'L', 2.2)]), // premium
      bill('Migros', '2026-05-18', [item('M-Budget Milch', 1, 'L', 1.4)]), // budget
      bill('Lidl', '2026-06-02', [item('Milch', 1, 'L', 1.75)]), // standard
    ];
    expect(buildComparison(bills, milkFilter({ tier: 'standard' })).rows).toHaveLength(1);
    expect(buildComparison(bills, milkFilter({ tier: 'premium' })).rows).toHaveLength(1);
    expect(buildComparison(bills, milkFilter({ tier: 'budget' })).rows).toHaveLength(1);
    // None are "sufficient" alone — they were not blended into one group.
    expect(buildComparison(bills, milkFilter({ tier: 'standard' })).sufficient).toBe(false);
  });

  it('does not compare different variants (different normalised item)', () => {
    const bills = [
      bill('Coop', '2026-05-06', [item('Tomato', 1, 'kg', 3.0)]),
      bill('Migros', '2026-05-18', [item('Cherry Tomato', 1, 'kg', 6.0)]),
    ];
    // "tomato" and "cherry tomato" are distinct keys → each alone, not compared.
    const g = buildComparison(bills, { ...milkFilter(), item: 'tomato', category: 'vegetables', quarter: 2 });
    expect(g.rows.map((r) => r.store)).toEqual(['Coop']);
  });

  it('does not compare across quarters or categories', () => {
    const bills = [
      bill('Coop', '2026-05-06', [item('Milch', 1, 'L', 1.9)]), // Q2
      bill('Migros', '2026-02-18', [item('Milch', 1, 'L', 1.8)]), // Q1
    ];
    expect(buildComparison(bills, milkFilter({ quarter: 2 })).rows).toHaveLength(1);
    expect(buildComparison(bills, milkFilter({ quarter: 1 })).rows).toHaveLength(1);
  });

  it('excludes incompatible unit dimensions instead of blending (kg vs pcs)', () => {
    const bills = [
      bill('Coop', '2026-05-06', [item('Milch', 1, 'L', 1.9)]),
      bill('Migros', '2026-05-18', [item('Milch', 1, 'L', 1.8)]),
      bill('Lidl', '2026-06-02', [item('Milch', 6, 'pcs', 9.0)]), // different dimension
    ];
    const g = buildComparison(bills, milkFilter());
    expect(g.unitDimension).toBe('L'); // dominant
    expect(g.rows).toHaveLength(2);
    expect(g.excludedCount).toBe(1);
  });

  it('excludes observations missing price or quantity', () => {
    const bills = [
      bill('Coop', '2026-05-06', [item('Milch', 1, 'L', 1.9)]),
      bill('Migros', '2026-05-18', [item('Milch', null, 'L', 1.8)]), // no qty
      bill('Lidl', '2026-06-02', [item('Milch', 1, 'L', null)]), // no price
    ];
    const g = buildComparison(bills, milkFilter());
    expect(g.rows).toHaveLength(1);
    expect(g.sufficient).toBe(false);
  });

  it('reports insufficient data for a single observation', () => {
    const bills = [bill('Coop', '2026-05-06', [item('Milch', 1, 'L', 1.9)])];
    const g = buildComparison(bills, milkFilter());
    expect(g.rows).toHaveLength(1);
    expect(g.sufficient).toBe(false);
    expect(g.lowest).toMatchObject({ store: 'Coop' });
  });

  it('honours a user tier override', () => {
    const bills = [
      bill('Coop', '2026-05-06', [item('Bio Milch', 1, 'L', 2.2, 'standard')]), // override
      bill('Migros', '2026-05-18', [item('Milch', 1, 'L', 1.8)]), // inferred standard
    ];
    const g = buildComparison(bills, milkFilter({ tier: 'standard' }));
    expect(g.rows).toHaveLength(2);
  });
});

describe('availableSelections', () => {
  it('lists eligible combos with store/observation counts, most comparable first', () => {
    const bills = [
      bill('Coop', '2026-05-06', [item('Milch', 1, 'L', 1.9), item('Bio Milch', 1, 'L', 2.2)]),
      bill('Migros', '2026-05-18', [item('Milch', 1, 'L', 1.8)]),
    ];
    const opts = availableSelections(bills);
    const standardMilk = opts.find((o) => o.item === 'milk' && o.tier === 'standard');
    expect(standardMilk).toMatchObject({ category: 'dairy', year: 2026, quarter: 2, observationCount: 2, storeCount: 2 });
    // Premium milk exists once, in one store.
    expect(opts.find((o) => o.item === 'milk' && o.tier === 'premium')).toMatchObject({ observationCount: 1, storeCount: 1 });
    // Standard (2 stores) ranks before premium (1 store).
    expect(opts[0]).toMatchObject({ tier: 'standard' });
  });

  it('omits ineligible items (unknown category / missing data)', () => {
    const bills = [
      bill('Coop', '2026-05-06', [item('Mystery XYZ', 1, 'pcs', 5.0), item('Milch', null, 'L', 1.9)]),
    ];
    expect(availableSelections(bills)).toHaveLength(0);
  });
});
