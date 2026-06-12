// Shopping list domain types. All shopping data is family-scoped, living under
// `families/{familyId}/...` alongside events, members, and title presets.

export type QuantityUnit = 'pcs' | 'kg' | 'g' | 'L' | 'ml' | 'pack';

export const UNIT_OPTIONS: readonly QuantityUnit[] = ['pcs', 'kg', 'g', 'L', 'ml', 'pack'];

// Seeded for a family the first time the Shopping tab is opened.
export const DEFAULT_SHOPS: readonly string[] = ['COOP', 'IKEA', 'Migros', 'Other'];

export interface ShoppingItem {
  id: string;
  familyId: string;
  title: string;
  quantity: number | null;
  unit: QuantityUnit | null;
  shopId: string | null;
  neededBy: string | null; // ISO date (yyyy-MM-dd)
  notes: string | null;
  addedBy: string | null;
  purchased: boolean;
  purchasedAt: string | null;
  purchasedBy: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Shop {
  id: string;
  familyId: string;
  name: string;
  order: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type ShoppingPresetSource = 'manual' | 'auto';

export interface ShoppingPreset {
  id: string;
  name: string;
  position: number;
  source: ShoppingPresetSource;
  createdAt: string;
  updatedAt: string;
}

export interface ShoppingUsage {
  id: string;
  original: string;
  useCount: number;
  suppressed?: boolean;
}
