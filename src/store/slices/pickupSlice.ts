import { createSlice, createAsyncThunk, PayloadAction, createSelector } from '@reduxjs/toolkit';
import { pickupService } from '../../services/firebase/pickupService';
import type { AddPickupInput, UpdatablePickupFields } from '../../services/firebase/pickupService';
import type { PickupTask, PickupStatus } from '../../types/pickup';

interface PickupState {
  pickups: PickupTask[];
  error: string | null;
}

const initialState: PickupState = { pickups: [], error: null };

export const addPickup = createAsyncThunk(
  'pickups/add',
  async ({ familyId, byUid, input }: { familyId: string; byUid: string; input: AddPickupInput }, { rejectWithValue }) => {
    try {
      return await pickupService.addPickup(familyId, input, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to add pickup');
    }
  },
);

export const updatePickup = createAsyncThunk(
  'pickups/update',
  async (
    { familyId, pickupId, data, byUid }: { familyId: string; pickupId: string; data: UpdatablePickupFields; byUid: string },
    { rejectWithValue },
  ) => {
    try {
      await pickupService.updatePickup(familyId, pickupId, data, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to update pickup');
    }
  },
);

export const setPickupStatus = createAsyncThunk(
  'pickups/setStatus',
  async (
    { familyId, pickupId, status, byUid }: { familyId: string; pickupId: string; status: PickupStatus; byUid: string },
    { rejectWithValue },
  ) => {
    try {
      await pickupService.setStatus(familyId, pickupId, status, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to update pickup');
    }
  },
);

export const deletePickup = createAsyncThunk(
  'pickups/delete',
  async ({ familyId, pickupId }: { familyId: string; pickupId: string }, { rejectWithValue }) => {
    try {
      await pickupService.deletePickup(familyId, pickupId);
      return pickupId;
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to delete pickup');
    }
  },
);

const pickupSlice = createSlice({
  name: 'pickups',
  initialState,
  reducers: {
    setPickups: (state, action: PayloadAction<PickupTask[]>) => {
      state.pickups = action.payload;
    },
    resetPickups: (state) => {
      state.pickups = [];
      state.error = null;
    },
  },
});

export const { setPickups, resetPickups } = pickupSlice.actions;
export default pickupSlice.reducer;

// Selectors
type WithPickups = { pickups: PickupState };
export const selectPickups = (s: WithPickups) => s.pickups.pickups;

// Sorted by date then time (ascending) — list/calendar order.
export const selectSortedPickups = createSelector([selectPickups], (rows) =>
  [...rows].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '')),
);
