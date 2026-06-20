import type { Bill, ProductTier } from '../types/bill';
import type { QuantityUnit } from '../types/shopping';
import { classifyItem, commodityOf, type ItemCategory } from './itemCategory';
import { effectiveTier } from './productTier';

// Pure, deterministic "fair price comparison" engine. Compares an equivalent
// item across stores only when normalised item + category + tier + quarter+year
// all match, and only within one unit dimension. No Firebase/UI imports.

export type UnitDimension = 'kg' | 'L' | 'pcs' | 'pack';

export interface Quarter {
  year: number;
  quarter: 1 | 2 | 3 | 4;
}

/** Quarter + year for an ISO date (yyyy-MM-dd). Null when unparseable. */
export function quarterOf(iso: string): Quarter | null {
  const m = /^(\d{4})-(\d{2})/.exec(iso ?? '');
  if (!m) return null;
  const year = +m[1];
  const month = +m[2];
  if (month < 1 || month > 12) return null;
  return { year, quarter: (Math.floor((month - 1) / 3) + 1) as 1 | 2 | 3 | 4 };
}

/** Convert a quantity to its canonical base unit per dimension (g→kg, ml→L). */
export function toCanonical(quantity: number, unit: QuantityUnit): { quantity: number; dimension: UnitDimension } {
  switch (unit) {
    case 'g':
      return { quantity: quantity / 1000, dimension: 'kg' };
    case 'kg':
      return { quantity, dimension: 'kg' };
    case 'ml':
      return { quantity: quantity / 1000, dimension: 'L' };
    case 'L':
      return { quantity, dimension: 'L' };
    case 'pcs':
      return { quantity, dimension: 'pcs' };
    case 'pack':
      return { quantity, dimension: 'pack' };
  }
}

export interface ComparisonRow {
  store: string;
  date: string; // ISO yyyy-MM-dd
  quantity: number; // original quantity as purchased
  unit: QuantityUnit; // original unit
  price: number;
  pricePerUnit: number; // price per canonical unit (per kg / L / pcs / pack)
  currency: string;
}

export interface ComparisonFilters {
  item: string; // normalised item key (commodityOf key)
  category: ItemCategory;
  tier: ProductTier;
  year: number;
  quarter: 1 | 2 | 3 | 4;
}

export interface ComparisonGroup {
  item: string;
  label: string | null; // commodity i18n key when merged, else null
  displayName: string; // representative original item name
  category: ItemCategory;
  tier: ProductTier;
  year: number;
  quarter: 1 | 2 | 3 | 4;
  unitDimension: UnitDimension | null;
  rows: ComparisonRow[];
  lowest: ComparisonRow | null;
  highest: ComparisonRow | null;
  excludedCount: number; // eligible rows in another unit dimension, not blended
  sufficient: boolean; // >= 2 comparable rows
}

interface Observation {
  key: string;
  label: string | null;
  displayName: string;
  category: ItemCategory;
  tier: ProductTier;
  year: number;
  quarter: 1 | 2 | 3 | 4;
  store: string;
  date: string;
  price: number;
  quantity: number;
  unit: QuantityUnit;
  canonicalQty: number;
  dimension: UnitDimension;
  pricePerUnit: number;
  currency: string;
}

// Every bill item that can be FAIRLY compared: known category, positive price,
// positive quantity, a unit, and a parseable quarter. Everything else is
// silently dropped here (the spec's exclusion rule).
function extractObservations(bills: Bill[]): Observation[] {
  const out: Observation[] = [];
  for (const bill of bills) {
    const q = quarterOf(bill.purchasedAt);
    if (!q) continue;
    for (const it of bill.items) {
      const category = classifyItem(it.name);
      if (category === 'unknown') continue;
      if (typeof it.price !== 'number' || it.price <= 0) continue;
      if (typeof it.quantity !== 'number' || it.quantity <= 0) continue;
      if (!it.unit) continue;
      const { key, labelKey } = commodityOf(it.name);
      const { quantity: canonicalQty, dimension } = toCanonical(it.quantity, it.unit);
      if (canonicalQty <= 0) continue;
      out.push({
        key,
        label: labelKey,
        displayName: it.name,
        category,
        tier: effectiveTier(it),
        year: q.year,
        quarter: q.quarter,
        store: bill.storeName,
        date: bill.purchasedAt,
        price: it.price,
        quantity: it.quantity,
        unit: it.unit,
        canonicalQty,
        dimension,
        pricePerUnit: it.price / canonicalQty,
        currency: bill.currency,
      });
    }
  }
  return out;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * Build the comparison for one item/category/tier/quarter selection. Picks the
 * dominant unit dimension and never blends dimensions; rows of any other
 * dimension are reported via `excludedCount`.
 */
export function buildComparison(bills: Bill[], filters: ComparisonFilters): ComparisonGroup {
  const matched = extractObservations(bills).filter(
    (o) =>
      o.key === filters.item &&
      o.category === filters.category &&
      o.tier === filters.tier &&
      o.year === filters.year &&
      o.quarter === filters.quarter,
  );

  const base: ComparisonGroup = {
    item: filters.item,
    label: matched[0]?.label ?? null,
    displayName: matched[0]?.displayName ?? filters.item,
    category: filters.category,
    tier: filters.tier,
    year: filters.year,
    quarter: filters.quarter,
    unitDimension: null,
    rows: [],
    lowest: null,
    highest: null,
    excludedCount: 0,
    sufficient: false,
  };
  if (!matched.length) return base;

  // Dominant dimension = the one with the most observations (deterministic tie
  // break by canonical order). Other-dimension rows are excluded, not blended.
  const order: UnitDimension[] = ['kg', 'L', 'pcs', 'pack'];
  const counts = new Map<UnitDimension, number>();
  for (const o of matched) counts.set(o.dimension, (counts.get(o.dimension) ?? 0) + 1);
  let dimension: UnitDimension = order[0];
  let best = -1;
  for (const d of order) {
    const c = counts.get(d) ?? 0;
    if (c > best) {
      best = c;
      dimension = d;
    }
  }

  const kept = matched.filter((o) => o.dimension === dimension);
  const rows: ComparisonRow[] = kept
    .map((o) => ({
      store: o.store,
      date: o.date,
      quantity: o.quantity,
      unit: o.unit,
      price: round2(o.price),
      pricePerUnit: round2(o.pricePerUnit),
      currency: o.currency,
    }))
    .sort((a, b) => a.pricePerUnit - b.pricePerUnit || a.date.localeCompare(b.date));

  return {
    ...base,
    unitDimension: dimension,
    rows,
    lowest: rows.length ? rows[0] : null,
    highest: rows.length ? rows[rows.length - 1] : null,
    excludedCount: matched.length - kept.length,
    sufficient: rows.length >= 2,
  };
}

export interface SelectionOption {
  item: string;
  displayName: string;
  label: string | null;
  category: ItemCategory;
  tier: ProductTier;
  year: number;
  quarter: 1 | 2 | 3 | 4;
  observationCount: number;
  storeCount: number;
}

/**
 * Distinct {item, category, tier, year, quarter} combinations that have at least
 * one eligible observation, for populating the filter pickers. Sorted so the
 * most comparable selections (most stores, then most observations) come first.
 */
export function availableSelections(bills: Bill[]): SelectionOption[] {
  const map = new Map<string, SelectionOption & { stores: Set<string> }>();
  for (const o of extractObservations(bills)) {
    const id = `${o.key}|${o.category}|${o.tier}|${o.year}-Q${o.quarter}`;
    const cur = map.get(id);
    if (cur) {
      cur.observationCount += 1;
      cur.stores.add(o.store);
    } else {
      map.set(id, {
        item: o.key,
        displayName: o.displayName,
        label: o.label,
        category: o.category,
        tier: o.tier,
        year: o.year,
        quarter: o.quarter,
        observationCount: 1,
        storeCount: 0,
        stores: new Set([o.store]),
      });
    }
  }
  return [...map.values()]
    .map(({ stores, ...rest }) => ({ ...rest, storeCount: stores.size }))
    .sort(
      (a, b) =>
        b.storeCount - a.storeCount ||
        b.observationCount - a.observationCount ||
        b.year - a.year ||
        b.quarter - a.quarter ||
        a.displayName.localeCompare(b.displayName),
    );
}
