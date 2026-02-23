import { createSlice, createAsyncThunk, PayloadAction, createSelector } from '@reduxjs/toolkit';

interface FamilyEvent {
  id: string;
  userId: string;
  familyMemberId: string;
  title: string;
  location?: string;
  startTime: string;
  endTime: string;
  notes?: string;
  status: string;
  labelId?: string;
  createdAt: string;
  updatedAt: string;
}

interface EventState {
  events: Record<string, FamilyEvent>;
  eventsByDate: Record<string, string[]>;
  isLoading: boolean;
  error: string | null;
  selectedEventId: string | null;
}

const initialState: EventState = {
  events: {},
  eventsByDate: {},
  isLoading: false,
  error: null,
  selectedEventId: null,
};

function groupByDate(events: Record<string, FamilyEvent>): Record<string, string[]> {
  const grouped: Record<string, string[]> = {};
  for (const event of Object.values(events)) {
    if (event.status === 'cancelled') continue;
    const date = event.startTime.split('T')[0];
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(event.id);
  }
  return grouped;
}

export const fetchEventsForDateRange = createAsyncThunk(
  'events/fetchForDateRange',
  async (
    _: { userId: string; startDate: string; endDate: string },
    { rejectWithValue },
  ) => {
    try {
      // TODO: Wire to eventService.getEventsForDateRange
      throw new Error('Not implemented');
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const createEvent = createAsyncThunk(
  'events/create',
  async (_: any, { rejectWithValue }) => {
    try {
      // TODO: Wire to eventService.createEvent
      throw new Error('Not implemented');
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const updateEvent = createAsyncThunk(
  'events/update',
  async (_: { eventId: string; data: Partial<FamilyEvent> }, { rejectWithValue }) => {
    try {
      // TODO: Wire to eventService.updateEvent
      throw new Error('Not implemented');
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const deleteEvent = createAsyncThunk(
  'events/delete',
  async (_: string, { rejectWithValue }) => {
    try {
      // TODO: Wire to eventService.deleteEvent
      throw new Error('Not implemented');
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

const eventSlice = createSlice({
  name: 'events',
  initialState,
  reducers: {
    setSelectedEvent: (state, action: PayloadAction<string | null>) => {
      state.selectedEventId = action.payload;
    },
    setEvents: (state, action: PayloadAction<FamilyEvent[]>) => {
      const eventsMap: Record<string, FamilyEvent> = {};
      action.payload.forEach((e) => {
        eventsMap[e.id] = e;
      });
      state.events = eventsMap;
      state.eventsByDate = groupByDate(eventsMap);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEventsForDateRange.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchEventsForDateRange.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(fetchEventsForDateRange.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(createEvent.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(createEvent.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(createEvent.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        const id = action.meta.arg;
        if (state.events[id]) {
          state.events[id].status = 'cancelled';
          state.eventsByDate = groupByDate(state.events);
        }
      });
  },
});

export const { setSelectedEvent, setEvents } = eventSlice.actions;
export default eventSlice.reducer;

export const selectEventsForDate = createSelector(
  [
    (state: { events: EventState }) => state.events.events,
    (state: { events: EventState }) => state.events.eventsByDate,
    (_: any, date: string) => date,
  ],
  (events, eventsByDate, date) =>
    (eventsByDate[date] || []).map((id) => events[id]).filter(Boolean),
);

export const selectEventById = (state: { events: EventState }, id: string) =>
  state.events.events[id];
