import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { shopsService } from '../../services/firebase/shopsService';
import type { Shop } from '../../types/shopping';

interface ShopsState {
  shops: Shop[];
  isLoading: boolean;
  error: string | null;
}

const initialState: ShopsState = {
  shops: [],
  isLoading: false,
  error: null,
};

export const seedDefaultShops = createAsyncThunk(
  'shops/seed',
  async (familyId: string, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: { user: { uid: string } | null } };
      const byUid = state.auth.user?.uid;
      if (!byUid) return false;
      return await shopsService.seedDefaultsIfEmpty(familyId, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to seed shops');
    }
  },
);

export const addShop = createAsyncThunk(
  'shops/add',
  async ({ familyId, name, byUid }: { familyId: string; name: string; byUid: string }, { rejectWithValue }) => {
    try {
      return await shopsService.addShop(familyId, name, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to add shop');
    }
  },
);

export const renameShop = createAsyncThunk(
  'shops/rename',
  async (
    { familyId, shopId, name, byUid }: { familyId: string; shopId: string; name: string; byUid: string },
    { rejectWithValue },
  ) => {
    try {
      await shopsService.renameShop(familyId, shopId, name, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to rename shop');
    }
  },
);

export const removeShop = createAsyncThunk(
  'shops/remove',
  async ({ familyId, shopId, byUid }: { familyId: string; shopId: string; byUid: string }, { rejectWithValue }) => {
    try {
      await shopsService.removeShop(familyId, shopId, byUid);
      return shopId;
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to remove shop');
    }
  },
);

const shopsSlice = createSlice({
  name: 'shops',
  initialState,
  reducers: {
    setShops: (state, action: PayloadAction<Shop[]>) => {
      state.shops = action.payload;
    },
    resetShops: (state) => {
      state.shops = [];
      state.error = null;
    },
  },
});

export const { setShops, resetShops } = shopsSlice.actions;
export default shopsSlice.reducer;

export const selectShops = (state: { shops: ShopsState }) => state.shops.shops;
export const selectShopById = (state: { shops: ShopsState }, id: string | null) =>
  id ? state.shops.shops.find((s) => s.id === id) ?? null : null;
