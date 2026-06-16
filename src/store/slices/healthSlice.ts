import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { healthService, type AddHealthEntryInput, type HealthMeta } from '../../services/firebase/healthService';
import { stepsService } from '../../services/firebase/stepsService';
import { sharedHealthService } from '../../services/firebase/sharedHealthService';
import type { HealthEntry, HealthProfile, ShareHealth, SharedHealthSnapshot, StepEntry } from '../../types/health';
import { DEFAULT_SHARE_HEALTH } from '../../types/health';
import { buildSharedSnapshot } from '../../utils/healthStats';

interface HealthState {
  entries: HealthEntry[]; // own private metrics
  profile: HealthProfile;
  share: ShareHealth;
  steps: StepEntry[]; // family-wide
  sharedHealth: SharedHealthSnapshot[]; // family members' opted-in snapshots
  error: string | null;
}

const initialState: HealthState = {
  entries: [],
  profile: { height: null, heightUnit: 'cm', age: null, gender: null },
  share: DEFAULT_SHARE_HEALTH,
  steps: [],
  sharedHealth: [],
  error: null,
};

type Rootish = { health: HealthState; auth: any; family: any };

// Republish (or clear) the owner's shared snapshot from a given entry set + share prefs.
async function publish(state: Rootish, entries: HealthEntry[], share: ShareHealth) {
  const uid = state.auth?.user?.uid;
  const familyId = state.family?.family?.id ?? state.auth?.userDoc?.familyId ?? null;
  if (!uid || !familyId) return;
  const snap = buildSharedSnapshot(entries, share, uid);
  if (snap) await sharedHealthService.setSnapshot(familyId, uid, snap);
  else await sharedHealthService.clearSnapshot(familyId, uid);
}

export const addHealthEntry = createAsyncThunk(
  'health/addEntry',
  async ({ uid, input }: { uid: string; input: AddHealthEntryInput }, { getState, rejectWithValue }) => {
    try {
      await healthService.addEntry(uid, input);
      const state = getState() as Rootish;
      const synthetic = {
        metricType: input.metricType,
        value: input.value,
        valueSecondary: input.valueSecondary ?? null,
        at: input.at ?? new Date().toISOString(),
      } as HealthEntry;
      try { await publish(state, [...state.health.entries, synthetic], state.health.share); } catch {}
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to add entry');
    }
  },
);

export const updateHealthEntry = createAsyncThunk(
  'health/updateEntry',
  async ({ uid, entryId, data }: { uid: string; entryId: string; data: Partial<AddHealthEntryInput> }, { getState, rejectWithValue }) => {
    try {
      await healthService.updateEntry(uid, entryId, data);
      const state = getState() as Rootish;
      const next = state.health.entries.map((e) => (e.id === entryId ? { ...e, ...data } as HealthEntry : e));
      try { await publish(state, next, state.health.share); } catch {}
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to update entry');
    }
  },
);

export const deleteHealthEntry = createAsyncThunk(
  'health/deleteEntry',
  async ({ uid, entryId }: { uid: string; entryId: string }, { getState, rejectWithValue }) => {
    try {
      await healthService.deleteEntry(uid, entryId);
      const state = getState() as Rootish;
      try { await publish(state, state.health.entries.filter((e) => e.id !== entryId), state.health.share); } catch {}
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to delete entry');
    }
  },
);

export const setHealthProfile = createAsyncThunk(
  'health/setProfile',
  async ({ uid, profile }: { uid: string; profile: Partial<HealthProfile> }, { rejectWithValue }) => {
    try {
      await healthService.setProfile(uid, profile);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to save profile');
    }
  },
);

export const setShareHealth = createAsyncThunk(
  'health/setShare',
  async ({ uid, share }: { uid: string; share: Partial<ShareHealth> }, { getState, rejectWithValue }) => {
    try {
      await healthService.setShare(uid, share);
      const state = getState() as Rootish;
      const nextShare = { ...state.health.share, ...share };
      try { await publish(state, state.health.entries, nextShare); } catch {}
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to update sharing');
    }
  },
);

export const upsertSteps = createAsyncThunk(
  'health/upsertSteps',
  async ({ familyId, memberId, date, count, byUid }: { familyId: string; memberId: string; date: string; count: number; byUid: string }, { rejectWithValue }) => {
    try {
      await stepsService.upsert(familyId, memberId, date, count, byUid);
    } catch (e: any) {
      return rejectWithValue(e?.message ?? 'Failed to save steps');
    }
  },
);

const healthSlice = createSlice({
  name: 'health',
  initialState,
  reducers: {
    setHealthEntries: (state, action: PayloadAction<HealthEntry[]>) => {
      state.entries = action.payload;
    },
    setHealthMeta: (state, action: PayloadAction<HealthMeta>) => {
      state.profile = action.payload.profile;
      state.share = action.payload.share;
    },
    setSteps: (state, action: PayloadAction<StepEntry[]>) => {
      state.steps = action.payload;
    },
    setSharedHealth: (state, action: PayloadAction<SharedHealthSnapshot[]>) => {
      state.sharedHealth = action.payload;
    },
    resetHealthOwn: (state) => {
      state.entries = [];
      state.profile = initialState.profile;
      state.share = DEFAULT_SHARE_HEALTH;
    },
    resetHealthFamily: (state) => {
      state.steps = [];
      state.sharedHealth = [];
    },
  },
});

export const { setHealthEntries, setHealthMeta, setSteps, setSharedHealth, resetHealthOwn, resetHealthFamily } =
  healthSlice.actions;
export default healthSlice.reducer;

// Selectors
type WithHealth = { health: HealthState };
export const selectHealthEntries = (s: WithHealth) => s.health.entries;
export const selectHealthProfile = (s: WithHealth) => s.health.profile;
export const selectShareHealth = (s: WithHealth) => s.health.share;
export const selectSteps = (s: WithHealth) => s.health.steps;
export const selectSharedHealth = (s: WithHealth) => s.health.sharedHealth;
