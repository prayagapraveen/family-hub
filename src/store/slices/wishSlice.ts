import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { wishService } from '../../services/firebase/wishService';
import type { AddWishInput, UpdatableWishFields } from '../../services/firebase/wishService';
import type { Wish, WishStatus } from '../../types/wish';
import { toggleVoteMap } from '../../utils/wishlist';

interface WishState {
  wishes: Wish[];
  error: string | null;
}

const initialState: WishState = { wishes: [], error: null };

export const addWish = createAsyncThunk(
  'wishes/add',
  async ({ familyId, byUid, input }: { familyId: string; byUid: string; input: AddWishInput }, { rejectWithValue }) => {
    try {
      return await wishService.addWish(familyId, input, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to add wish');
    }
  },
);

export const updateWish = createAsyncThunk(
  'wishes/update',
  async (
    { familyId, wishId, data, byUid }: { familyId: string; wishId: string; data: UpdatableWishFields; byUid: string },
    { rejectWithValue },
  ) => {
    try {
      await wishService.updateWish(familyId, wishId, data, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to update wish');
    }
  },
);

export const setWishStatus = createAsyncThunk(
  'wishes/setStatus',
  async (
    { familyId, wishId, status, byUid }: { familyId: string; wishId: string; status: WishStatus; byUid: string },
    { rejectWithValue },
  ) => {
    try {
      await wishService.setStatus(familyId, wishId, status, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to update status');
    }
  },
);

export const toggleWishVote = createAsyncThunk(
  'wishes/toggleVote',
  async ({ familyId, wishId, uid }: { familyId: string; wishId: string; uid: string }, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { wishes: WishState };
      const wish = state.wishes.wishes.find((w) => w.id === wishId);
      const next = toggleVoteMap(wish?.votes ?? {}, uid);
      await wishService.setVotes(familyId, wishId, next);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to vote');
    }
  },
);

export const deleteWish = createAsyncThunk(
  'wishes/delete',
  async ({ familyId, wishId }: { familyId: string; wishId: string }, { rejectWithValue }) => {
    try {
      await wishService.deleteWish(familyId, wishId);
      return wishId;
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to delete wish');
    }
  },
);

const wishSlice = createSlice({
  name: 'wishes',
  initialState,
  reducers: {
    setWishes: (state, action: PayloadAction<Wish[]>) => {
      state.wishes = action.payload;
    },
    resetWishes: (state) => {
      state.wishes = [];
      state.error = null;
    },
  },
});

export const { setWishes, resetWishes } = wishSlice.actions;
export default wishSlice.reducer;

export const selectWishes = (s: { wishes: WishState }) => s.wishes.wishes;
