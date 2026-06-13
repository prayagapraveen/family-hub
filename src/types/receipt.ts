import type { QuantityUnit } from './shopping';

// A single candidate item parsed from a receipt, before the user reviews it.
// `price` is the line price (used by bill capture; the shopping-list import
// ignores it).
export interface ExtractedItem {
  name: string;
  quantity: number | null;
  unit: QuantityUnit | null;
  price: number | null;
}

// The result of reading a receipt: a best-effort shop name, candidate items, the
// bill total, and the purchase date (ISO yyyy-MM-dd) — all null when not detected.
export interface ExtractedReceipt {
  shopName: string | null;
  items: ExtractedItem[];
  total: number | null;
  date: string | null;
}
