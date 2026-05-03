import { createSlice, createAsyncThunk, PayloadAction, createSelector } from '@reduxjs/toolkit';
import { eventService } from '../../services/firebase/eventService';
import { titleUsageService } from '../../services/firebase/titleUsageService';
import { titlePresetsService } from '../../services/firebase/titlePresetsService';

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
    { userId, startDate, endDate }: { userId: string; startDate: string; endDate: string },
    { dispatch, rejectWithValue },
  ) => {
    try {
      const events = await eventService.getEventsForDateRange(userId, startDate, endDate);
      dispatch(setEvents(events as FamilyEvent[]));
      return events;
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const createEvent = createAsyncThunk(
  'events/create',
  async (eventData: any, { rejectWithValue }) => {
    try {
      const id = await eventService.createEvent(eventData);

      // Track title usage and auto-promote at threshold. Failures here must not
      // block the event create — log and move on.
      if (eventData.userId && typeof eventData.title === 'string' && eventData.title.trim()) {
        try {
          const usage = await titleUsageService.recordTitleUse(eventData.userId, eventData.title);
          if (usage) {
            await titlePresetsService.autoPromoteIfThresholdReached(
              eventData.userId,
              eventData.title,
              usage.useCount,
              usage.suppressed,
            );
          }
        } catch (err) {
          console.warn('[events] title usage tracking failed', err);
        }
      }

      return { id, ...eventData };
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const updateEvent = createAsyncThunk(
  'events/update',
  async ({ eventId, data }: { eventId: string; data: Partial<FamilyEvent> }, { rejectWithValue }) => {
    try {
      await eventService.updateEvent(eventId, data);
      return { eventId, data };
    } catch (e: any) {
      return rejectWithValue(e.message);
    }
  },
);

export const deleteEvent = createAsyncThunk(
  'events/delete',
  async (eventId: string, { rejectWithValue }) => {
    try {
      await eventService.deleteEvent(eventId);
      return eventId;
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
      state.events = { ...state.events, ...eventsMap };
      state.eventsByDate = groupByDate(state.events);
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
      .addCase(createEvent.fulfilled, (state, action) => {
        state.isLoading = false;
        const event = action.payload as FamilyEvent;
        state.events[event.id] = event;
        state.eventsByDate = groupByDate(state.events);
      })
      .addCase(createEvent.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(updateEvent.fulfilled, (state, action) => {
        const { eventId, data } = action.payload;
        if (state.events[eventId]) {
          state.events[eventId] = { ...state.events[eventId], ...data };
          state.eventsByDate = groupByDate(state.events);
        }
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        const id = action.payload;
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
