import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { choreService } from '../../services/firebase/choreService';
import type { AddChoreInput, UpdatableChoreFields } from '../../services/firebase/choreService';
import { choreCompletionService } from '../../services/firebase/choreCompletionService';
import { rewardService } from '../../services/firebase/rewardService';
import type { Chore, ChoreCompletion, Reward, RewardRedemption } from '../../types/chore';

interface ChoreState {
  chores: Chore[];
  completions: ChoreCompletion[];
  rewards: Reward[];
  redemptions: RewardRedemption[];
  error: string | null;
}

const initialState: ChoreState = {
  chores: [],
  completions: [],
  rewards: [],
  redemptions: [],
  error: null,
};

export const addChore = createAsyncThunk(
  'chores/add',
  async ({ familyId, byUid, input }: { familyId: string; byUid: string; input: AddChoreInput }, { rejectWithValue }) => {
    try {
      return await choreService.addChore(familyId, input, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to add chore');
    }
  },
);

export const updateChore = createAsyncThunk(
  'chores/update',
  async (
    { familyId, choreId, data, byUid }: { familyId: string; choreId: string; data: UpdatableChoreFields; byUid: string },
    { rejectWithValue },
  ) => {
    try {
      await choreService.updateChore(familyId, choreId, data, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to update chore');
    }
  },
);

export const archiveChore = createAsyncThunk(
  'chores/archive',
  async ({ familyId, choreId, byUid }: { familyId: string; choreId: string; byUid: string }, { rejectWithValue }) => {
    try {
      await choreService.archiveChore(familyId, choreId, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to archive chore');
    }
  },
);

export const logCompletion = createAsyncThunk(
  'chores/logCompletion',
  async (
    {
      familyId,
      chore,
      memberId,
      byUid,
      nowIso,
    }: { familyId: string; chore: Chore; memberId: string; byUid: string; nowIso: string },
    { rejectWithValue },
  ) => {
    try {
      return await choreCompletionService.logCompletion(familyId, chore, memberId, byUid, nowIso);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to log completion');
    }
  },
);

export const addReward = createAsyncThunk(
  'chores/addReward',
  async ({ familyId, name, cost, byUid }: { familyId: string; name: string; cost: number; byUid: string }, { rejectWithValue }) => {
    try {
      return await rewardService.addReward(familyId, name, cost, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to add reward');
    }
  },
);

export const removeReward = createAsyncThunk(
  'chores/removeReward',
  async ({ familyId, rewardId, byUid }: { familyId: string; rewardId: string; byUid: string }, { rejectWithValue }) => {
    try {
      await rewardService.removeReward(familyId, rewardId, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to remove reward');
    }
  },
);

export const redeemReward = createAsyncThunk(
  'chores/redeem',
  async (
    { familyId, reward, memberId, byUid }: { familyId: string; reward: Reward; memberId: string; byUid: string },
    { rejectWithValue },
  ) => {
    try {
      return await rewardService.redeem(familyId, reward, memberId, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to redeem reward');
    }
  },
);

const choreSlice = createSlice({
  name: 'chores',
  initialState,
  reducers: {
    setChores: (state, action: PayloadAction<Chore[]>) => {
      state.chores = action.payload;
    },
    setChoreCompletions: (state, action: PayloadAction<ChoreCompletion[]>) => {
      state.completions = action.payload;
    },
    setRewards: (state, action: PayloadAction<Reward[]>) => {
      state.rewards = action.payload;
    },
    setRewardRedemptions: (state, action: PayloadAction<RewardRedemption[]>) => {
      state.redemptions = action.payload;
    },
    resetChores: (state) => {
      state.chores = [];
      state.completions = [];
      state.rewards = [];
      state.redemptions = [];
      state.error = null;
    },
  },
});

export const {
  setChores,
  setChoreCompletions,
  setRewards,
  setRewardRedemptions,
  resetChores,
} = choreSlice.actions;
export default choreSlice.reducer;

// Selectors
type WithChores = { chores: ChoreState };
export const selectChores = (s: WithChores) => s.chores.chores;
export const selectChoreCompletions = (s: WithChores) => s.chores.completions;
export const selectRewards = (s: WithChores) => s.chores.rewards;
export const selectRewardRedemptions = (s: WithChores) => s.chores.redemptions;
