import type { QuantityUnit } from './shopping';

// Product quality tier, used for fair cross-store price comparison. Items are
// only compared within the same tier.
export type ProductTier = 'budget' | 'standard' | 'premium';

// A priced line item on a stored bill. `normalizedName` (case/whitespace-
// insensitive) is persisted so insights can group items with a cheap equality.
export interface BillItem {
  name: string;
  normalizedName: string;
  quantity: number | null;
  unit: QuantityUnit | null;
  price: number | null;
  // Optional user-set tier override. When absent, the tier is inferred from the
  // name (see utils/productTier). Additive + backward-compatible.
  tier?: ProductTier | null;
}

// A paid bill, family-scoped. The receipt image is never stored — only this data.
export interface Bill {
  id: string;
  familyId: string;
  shopId: string | null;
  storeName: string;
  purchasedAt: string; // ISO date (yyyy-MM-dd)
  total: number;
  currency: string;
  items: BillItem[];
  addedBy: string | null;
  createdAt: string;
  updatedAt: string;
}
