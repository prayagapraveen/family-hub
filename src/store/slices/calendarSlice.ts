import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { addDays, subDays, addWeeks, subWeeks, addMonths, subMonths, format } from 'date-fns';

type ViewType = 'day' | 'week' | 'month' | 'list';

interface CalendarState {
  selectedDate: string;
  viewType: ViewType;
  filterMemberIds: string[];
  filterLabelIds: string[];
}

const initialState: CalendarState = {
  selectedDate: format(new Date(), 'yyyy-MM-dd'),
  viewType: 'month',
  filterMemberIds: [],
  filterLabelIds: [],
};

const calendarSlice = createSlice({
  name: 'calendar',
  initialState,
  reducers: {
    setSelectedDate: (state, action: PayloadAction<string>) => { state.selectedDate = action.payload; },
    setViewType: (state, action: PayloadAction<ViewType>) => { state.viewType = action.payload; },
    toggleMemberFilter: (state, action: PayloadAction<string>) => {
      const idx = state.filterMemberIds.indexOf(action.payload);
      if (idx >= 0) state.filterMemberIds.splice(idx, 1);
      else state.filterMemberIds.push(action.payload);
    },
    toggleLabelFilter: (state, action: PayloadAction<string>) => {
      const idx = state.filterLabelIds.indexOf(action.payload);
      if (idx >= 0) state.filterLabelIds.splice(idx, 1);
      else state.filterLabelIds.push(action.payload);
    },
    clearFilters: (state) => { state.filterMemberIds = []; state.filterLabelIds = []; },
    goToToday: (state) => { state.selectedDate = format(new Date(), 'yyyy-MM-dd'); },
    navigateForward: (state) => {
      const d = new Date(state.selectedDate);
      const next =
        state.viewType === 'day'
          ? addDays(d, 1)
          : state.viewType === 'week'
            ? addWeeks(d, 1)
            : state.viewType === 'list'
              ? addDays(d, 14)
              : addMonths(d, 1);
      state.selectedDate = format(next, 'yyyy-MM-dd');
    },
    navigateBackward: (state) => {
      const d = new Date(state.selectedDate);
      const prev =
        state.viewType === 'day'
          ? subDays(d, 1)
          : state.viewType === 'week'
            ? subWeeks(d, 1)
            : state.viewType === 'list'
              ? subDays(d, 14)
              : subMonths(d, 1);
      state.selectedDate = format(prev, 'yyyy-MM-dd');
    },
  },
});

export const { setSelectedDate, setViewType, toggleMemberFilter, toggleLabelFilter, clearFilters, goToToday, navigateForward, navigateBackward } = calendarSlice.actions;
export default calendarSlice.reducer;
