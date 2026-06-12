import type { QuantityUnit } from './shopping';

// A single candidate item parsed from a receipt, before the user reviews it.
export interface ExtractedItem {
  name: string;
  quantity: number | null;
  unit: QuantityUnit | null;
}

// The result of reading a receipt: a best-effort shop name plus candidate items.
export interface ExtractedReceipt {
  shopName: string | null;
  items: ExtractedItem[];
}
