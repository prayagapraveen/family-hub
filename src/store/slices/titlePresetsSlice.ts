import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { titlePresetsService } from '../../services/firebase/titlePresetsService';
import { titleUsageService } from '../../services/firebase/titleUsageService';
import { TitlePreset } from '../../types/titlePreset';
import { titleIdFor } from '../../utils/defaultEmojis';

interface TitlePresetsState {
  presets: TitlePreset[];
  isLoading: boolean;
  error: string | null;
}

const initialState: TitlePresetsState = {
  presets: [],
  isLoading: false,
  error: null,
};

export const fetchTitlePresets = createAsyncThunk(
  'titlePresets/fetch',
  async (uid: string, { rejectWithValue }) => {
    try {
      return await titlePresetsService.getPresets(uid);
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const seedTitlePresets = createAsyncThunk(
  'titlePresets/seed',
  async (uid: string, { dispatch, rejectWithValue }) => {
    try {
      const seeded = await titlePresetsService.seedDefaultsIfEmpty(uid);
      if (seeded) await dispatch(fetchTitlePresets(uid));
      return seeded;
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const createTitlePreset = createAsyncThunk(
  'titlePresets/create',
  async (
    { uid, name, defaultLabelId }: { uid: string; name: string; defaultLabelId?: string },
    { dispatch, rejectWithValue },
  ) => {
    try {
      await titlePresetsService.addPreset(uid, { name, defaultLabelId, source: 'user' });
      await dispatch(fetchTitlePresets(uid));
      return true;
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const updateTitlePresetThunk = createAsyncThunk(
  'titlePresets/update',
  async (
    { uid, presetId, data }: { uid: string; presetId: string; data: Partial<TitlePreset> },
    { dispatch, rejectWithValue },
  ) => {
    try {
      await titlePresetsService.updatePreset(uid, presetId, data);
      await dispatch(fetchTitlePresets(uid));
      return true;
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const deleteTitlePresetThunk = createAsyncThunk(
  'titlePresets/delete',
  async (
    { uid, preset }: { uid: string; preset: TitlePreset },
    { dispatch, rejectWithValue },
  ) => {
    try {
      await titlePresetsService.deletePreset(uid, preset.id);
      // Suppress re-promotion of the same title if this was an auto preset.
      if (preset.source === 'auto') {
        try {
          await titleUsageService.markSuppressed(uid, titleIdFor(preset.name));
        } catch {
          // Usage doc may not exist (edge case); ignore.
        }
      }
      await dispatch(fetchTitlePresets(uid));
      return true;
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

const titlePresetsSlice = createSlice({
  name: 'titlePresets',
  initialState,
  reducers: {
    setPresets: (state, action: PayloadAction<TitlePreset[]>) => {
      state.presets = [...action.payload].sort((a, b) => a.position - b.position);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTitlePresets.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTitlePresets.fulfilled, (state, action) => {
        state.isLoading = false;
        state.presets = [...action.payload].sort((a, b) => a.position - b.position);
      })
      .addCase(fetchTitlePresets.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setPresets } = titlePresetsSlice.actions;
export default titlePresetsSlice.reducer;
