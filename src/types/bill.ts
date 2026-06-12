import type { QuantityUnit } from './shopping';

// A priced line item on a stored bill. `normalizedName` (case/whitespace-
// insensitive) is persisted so insights can group items with a cheap equality.
export interface BillItem {
  name: string;
  normalizedName: string;
  quantity: number | null;
  unit: QuantityUnit | null;
  price: number | null;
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
