import { createSlice, createAsyncThunk, PayloadAction, createSelector } from '@reduxjs/toolkit';
import { shoppingService } from '../../services/firebase/shoppingService';
import type { AddShoppingItemInput, UpdatableItemFields } from '../../services/firebase/shoppingService';
import { shoppingUsageService } from '../../services/firebase/shoppingUsageService';
import { shoppingPresetsService } from '../../services/firebase/shoppingPresetsService';
import type { ShoppingItem, ShoppingPreset } from '../../types/shopping';
import { filterAndSortItems } from '../../utils/shopping';

interface ShoppingState {
  items: ShoppingItem[];
  presets: ShoppingPreset[];
  activeShopId: string | null; // null === "All"
  isLoading: boolean;
  error: string | null;
}

const initialState: ShoppingState = {
  items: [],
  presets: [],
  activeShopId: null,
  isLoading: false,
  error: null,
};

export const addShoppingItem = createAsyncThunk(
  'shopping/add',
  async (
    { familyId, byUid, input }: { familyId: string; byUid: string; input: AddShoppingItemInput },
    { rejectWithValue },
  ) => {
    try {
      const id = await shoppingService.addItem(familyId, input, byUid);
      // Track usage and auto-promote frequently added titles to presets.
      try {
        const usage = await shoppingUsageService.recordItemUse(familyId, input.title);
        if (usage) {
          await shoppingPresetsService.autoPromoteIfThresholdReached(
            familyId,
            input.title,
            usage.useCount,
            usage.suppressed,
            byUid,
          );
        }
      } catch {
        // usage/promotion is best-effort; never block item creation on it
      }
      return id;
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to add item');
    }
  },
);

export const updateShoppingItem = createAsyncThunk(
  'shopping/update',
  async (
    { familyId, itemId, data, byUid }: { familyId: string; itemId: string; data: UpdatableItemFields; byUid: string },
    { rejectWithValue },
  ) => {
    try {
      await shoppingService.updateItem(familyId, itemId, data, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to update item');
    }
  },
);

export const togglePurchased = createAsyncThunk(
  'shopping/togglePurchased',
  async (
    { familyId, itemId, purchased, byUid }: { familyId: string; itemId: string; purchased: boolean; byUid: string },
    { rejectWithValue },
  ) => {
    try {
      await shoppingService.setPurchased(familyId, itemId, purchased, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to update item');
    }
  },
);

export const deleteShoppingItem = createAsyncThunk(
  'shopping/delete',
  async ({ familyId, itemId }: { familyId: string; itemId: string }, { rejectWithValue }) => {
    try {
      await shoppingService.deleteItem(familyId, itemId);
      return itemId;
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to delete item');
    }
  },
);

export const sweepShoppingArchive = createAsyncThunk(
  'shopping/sweepArchive',
  async (familyId: string, { rejectWithValue }) => {
    try {
      return await shoppingService.sweepArchive(familyId);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to archive items');
    }
  },
);

export const removeShoppingPreset = createAsyncThunk(
  'shopping/removePreset',
  async ({ familyId, preset }: { familyId: string; preset: ShoppingPreset }, { rejectWithValue }) => {
    try {
      await shoppingPresetsService.deletePreset(familyId, preset);
      return preset.id;
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to remove preset');
    }
  },
);

const shoppingSlice = createSlice({
  name: 'shopping',
  initialState,
  reducers: {
    setShoppingItems: (state, action: PayloadAction<ShoppingItem[]>) => {
      state.items = action.payload;
    },
    setShoppingPresets: (state, action: PayloadAction<ShoppingPreset[]>) => {
      state.presets = action.payload;
    },
    setActiveShop: (state, action: PayloadAction<string | null>) => {
      state.activeShopId = action.payload;
    },
    resetShopping: (state) => {
      state.items = [];
      state.presets = [];
      state.activeShopId = null;
      state.error = null;
    },
  },
});

export const { setShoppingItems, setShoppingPresets, setActiveShop, resetShopping } =
  shoppingSlice.actions;
export default shoppingSlice.reducer;

// Selectors

const selectItems = (state: { shopping: ShoppingState }) => state.shopping.items;
export const selectActiveShopId = (state: { shopping: ShoppingState }) => state.shopping.activeShopId;
export const selectShoppingPresets = (state: { shopping: ShoppingState }) => state.shopping.presets;

/**
 * Items for the active shop filter, sorted: unpurchased first (alphabetical by
 * title), then purchased (most recent purchasedAt first). Archived items are
 * already excluded by the subscription query.
 */
export const selectVisibleItems = createSelector(
  [selectItems, selectActiveShopId],
  (items, activeShopId) => filterAndSortItems(items, activeShopId),
);

export const selectUnpurchasedCount = createSelector([selectVisibleItems], (items) =>
  items.filter((i) => !i.purchased).length,
);
