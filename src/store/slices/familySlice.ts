import { createSlice, createAsyncThunk, PayloadAction, createSelector } from '@reduxjs/toolkit';

interface FamilyMember {
  id: string;
  userId: string;
  name: string;
  relationship: string;
  email?: string;
  phone?: string;
  avatarColor: string;
  createdAt: string;
  updatedAt: string;
}

interface FamilyState {
  members: FamilyMember[];
  isLoading: boolean;
  error: string | null;
}

const initialState: FamilyState = { members: [], isLoading: false, error: null };

export const fetchFamilyMembers = createAsyncThunk(
  'family/fetch',
  async (_: string, { rejectWithValue }) => {
    try {
      // TODO: Wire to familyService.getFamilyMembers
      throw new Error('Not implemented');
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const addFamilyMember = createAsyncThunk(
  'family/add',
  async (_: { userId: string; data: any }, { rejectWithValue }) => {
    try {
      // TODO: Wire to familyService.addFamilyMember
      throw new Error('Not implemented');
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const removeFamilyMember = createAsyncThunk(
  'family/remove',
  async (_: { userId: string; memberId: string }, { rejectWithValue }) => {
    try {
      // TODO: Wire to familyService.deleteFamilyMember
      throw new Error('Not implemented');
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

const familySlice = createSlice({
  name: 'family',
  initialState,
  reducers: {
    setMembers: (state, action: PayloadAction<FamilyMember[]>) => {
      state.members = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFamilyMembers.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchFamilyMembers.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(fetchFamilyMembers.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(addFamilyMember.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(addFamilyMember.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(addFamilyMember.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(removeFamilyMember.fulfilled, (state, action) => {
        state.members = state.members.filter((m) => m.id !== action.meta.arg.memberId);
      });
  },
});

export const { setMembers } = familySlice.actions;
export default familySlice.reducer;

export const selectMemberById = (state: { family: FamilyState }, id: string) =>
  state.family.members.find((m) => m.id === id);

export const selectMemberNameMap = createSelector(
  [(state: { family: FamilyState }) => state.family.members],
  (members) => Object.fromEntries(members.map((m) => [m.id, m.name])),
);
