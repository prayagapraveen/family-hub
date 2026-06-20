import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { billService } from '../../services/firebase/billService';
import type { AddBillInput } from '../../services/firebase/billService';
import type { Bill, BillItem } from '../../types/bill';

interface BillState {
  bills: Bill[];
  isLoading: boolean;
  error: string | null;
}

const initialState: BillState = { bills: [], isLoading: false, error: null };

export const addBill = createAsyncThunk(
  'bills/add',
  async ({ familyId, byUid, input }: { familyId: string; byUid: string; input: AddBillInput }, { rejectWithValue }) => {
    try {
      return await billService.addBill(familyId, input, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to save bill');
    }
  },
);

export const updateBillItems = createAsyncThunk(
  'bills/updateItems',
  async (
    { familyId, byUid, billId, items }: { familyId: string; byUid: string; billId: string; items: BillItem[] },
    { rejectWithValue },
  ) => {
    try {
      await billService.updateBillItems(familyId, billId, items, byUid);
      return { billId, items };
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to update bill');
    }
  },
);

export const deleteBill = createAsyncThunk(
  'bills/delete',
  async ({ familyId, billId }: { familyId: string; billId: string }, { rejectWithValue }) => {
    try {
      await billService.deleteBill(familyId, billId);
      return billId;
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to delete bill');
    }
  },
);

export const deleteAllBills = createAsyncThunk(
  'bills/deleteAll',
  async ({ familyId }: { familyId: string }, { rejectWithValue }) => {
    try {
      await billService.deleteAllBills(familyId);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to delete bills');
    }
  },
);

const billSlice = createSlice({
  name: 'bills',
  initialState,
  reducers: {
    setBills: (state, action: PayloadAction<Bill[]>) => {
      state.bills = action.payload;
    },
    resetBills: (state) => {
      state.bills = [];
      state.error = null;
    },
  },
});

export const { setBills, resetBills } = billSlice.actions;
export default billSlice.reducer;

export const selectBills = (state: { bills: BillState }) => state.bills.bills;
export const selectBillById = (state: { bills: BillState }, id: string) =>
  state.bills.bills.find((b) => b.id === id) ?? null;
