import type { Bill } from '../types/bill';
import { normalizeTitle } from './defaultEmojis';

// Pure analytics over stored bills. No Firebase/IO — fully unit-testable.

export interface SpendPeriod {
  key: string; // 'YYYY-MM' (month) or the Monday 'YYYY-MM-DD' (week)
  total: number;
}

export interface TopItem {
  name: string; // display name (first seen)
  normalizedName: string;
  total: number; // cumulative spend
  count: number; // number of occurrences
}

export interface PricePoint {
  date: string;
  store: string;
  price: number;
  quantity: number | null;
  change: 'up' | 'down' | 'same' | null; // vs the previous (older) purchase
}

export interface FlaggedBill {
  billId: string;
  storeName: string;
  date: string;
  total: number;
  average: number; // the store's prior average this exceeded
}

export const monthKey = (iso: string): string => iso.slice(0, 7);

// The Monday (UTC) of the week containing `iso` — deterministic week grouping.
export function weekKey(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.getUTCDay(); // 0 Sun … 6 Sat
  d.setUTCDate(d.getUTCDate() + (day === 0 ? -6 : 1 - day));
  return d.toISOString().slice(0, 10);
}

function sumByPeriod(bills: Bill[], keyOf: (iso: string) => string): SpendPeriod[] {
  const map = new Map<string, number>();
  for (const b of bills) map.set(keyOf(b.purchasedAt), (map.get(keyOf(b.purchasedAt)) ?? 0) + b.total);
  return [...map.entries()].map(([key, total]) => ({ key, total })).sort((a, b) => b.key.localeCompare(a.key));
}

export const spendByMonth = (bills: Bill[]): SpendPeriod[] => sumByPeriod(bills, monthKey);
export const spendByWeek = (bills: Bill[]): SpendPeriod[] => sumByPeriod(bills, weekKey);

function aggregateItems(bills: Bill[]): Map<string, TopItem> {
  const map = new Map<string, TopItem>();
  for (const b of bills) {
    for (const it of b.items) {
      const key = it.normalizedName || normalizeTitle(it.name);
      const cur = map.get(key) ?? { name: it.name, normalizedName: key, total: 0, count: 0 };
      // `count` = units bought: sum the integer quantity (Menge) when present,
      // else one per occurrence (weight/volume items count as a single buy).
      const units =
        typeof it.quantity === 'number' && Number.isInteger(it.quantity) && it.quantity > 0 ? it.quantity : 1;
      cur.total += typeof it.price === 'number' ? it.price : 0;
      cur.count += units;
      map.set(key, cur);
    }
  }
  return map;
}

export function topCosts(bills: Bill[], n = 5): TopItem[] {
  return [...aggregateItems(bills).values()]
    .filter((i) => i.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, n);
}

export function topRepeated(bills: Bill[], n = 5): TopItem[] {
  return [...aggregateItems(bills).values()]
    .sort((a, b) => b.count - a.count || b.total - a.total)
    .slice(0, n);
}

export function priceHistory(bills: Bill[], normalizedName: string): PricePoint[] {
  const entries: { date: string; store: string; price: number; quantity: number | null }[] = [];
  for (const b of bills) {
    for (const it of b.items) {
      if (it.normalizedName === normalizedName && typeof it.price === 'number') {
        entries.push({ date: b.purchasedAt, store: b.storeName, price: it.price, quantity: it.quantity });
      }
    }
  }
  entries.sort((a, b) => b.date.localeCompare(a.date)); // most-recent-first
  return entries.map((e, i) => {
    const older = entries[i + 1];
    let change: PricePoint['change'] = null;
    if (older) change = e.price > older.price ? 'up' : e.price < older.price ? 'down' : 'same';
    return { ...e, change };
  });
}

const storeKey = (b: Bill): string => b.shopId ?? normalizeTitle(b.storeName);

export function flagHighBills(
  bills: Bill[],
  opts: { factor?: number; minPrior?: number } = {},
): FlaggedBill[] {
  const factor = opts.factor ?? 1.5;
  const minPrior = opts.minPrior ?? 3;
  const flagged: FlaggedBill[] = [];
  for (const b of bills) {
    const key = storeKey(b);
    const prior = bills.filter((o) => o.id !== b.id && storeKey(o) === key && o.purchasedAt < b.purchasedAt);
    if (prior.length < minPrior) continue;
    const average = prior.reduce((s, o) => s + o.total, 0) / prior.length;
    if (average > 0 && b.total > factor * average) {
      flagged.push({ billId: b.id, storeName: b.storeName, date: b.purchasedAt, total: b.total, average });
    }
  }
  return flagged;
}
