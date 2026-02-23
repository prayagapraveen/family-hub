import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

interface EventLabel {
  id: string;
  name: string;
  color: string;
  userId: string;
}

interface LabelState {
  labels: EventLabel[];
  isLoading: boolean;
  error: string | null;
}

const initialState: LabelState = { labels: [], isLoading: false, error: null };

export const fetchLabels = createAsyncThunk(
  'labels/fetch',
  async (_: string, { rejectWithValue }) => {
    try {
      // TODO: Wire to Firestore labels collection
      throw new Error('Not implemented');
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const createLabel = createAsyncThunk(
  'labels/create',
  async (_: { userId: string; name: string; color: string }, { rejectWithValue }) => {
    try {
      // TODO: Wire to Firestore
      throw new Error('Not implemented');
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const deleteLabel = createAsyncThunk(
  'labels/delete',
  async (_: string, { rejectWithValue }) => {
    try {
      // TODO: Wire to Firestore
      throw new Error('Not implemented');
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

const labelSlice = createSlice({
  name: 'labels',
  initialState,
  reducers: {
    setLabels: (state, action: PayloadAction<EventLabel[]>) => {
      state.labels = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLabels.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchLabels.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(fetchLabels.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setLabels } = labelSlice.actions;
export default labelSlice.reducer;

export const selectLabelById = (state: { labels: LabelState }, id: string) =>
  state.labels.labels.find((l) => l.id === id);
