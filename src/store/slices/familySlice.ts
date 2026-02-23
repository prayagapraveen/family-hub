import { createSlice, createAsyncThunk, PayloadAction, createSelector } from '@reduxjs/toolkit';
import { familyService } from '../../services/firebase/familyService';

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
  async (userId: string, { dispatch, rejectWithValue }) => {
    try {
      const members = await familyService.getFamilyMembers(userId);
      dispatch(setMembers(members as FamilyMember[]));
      return members;
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const addFamilyMember = createAsyncThunk(
  'family/add',
  async ({ userId, data }: { userId: string; data: any }, { dispatch, rejectWithValue }) => {
    try {
      const id = await familyService.addFamilyMember(userId, data);
      dispatch(fetchFamilyMembers(userId));
      return id;
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const removeFamilyMember = createAsyncThunk(
  'family/remove',
  async ({ userId, memberId }: { userId: string; memberId: string }, { rejectWithValue }) => {
    try {
      await familyService.deleteFamilyMember(userId, memberId);
      return { memberId };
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
        state.members = state.members.filter((m) => m.id !== action.payload.memberId);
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
