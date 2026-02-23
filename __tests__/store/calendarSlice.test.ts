import calendarReducer, {
  setSelectedDate,
  setViewType,
  toggleMemberFilter,
  toggleLabelFilter,
  clearFilters,
  goToToday,
  navigateForward,
  navigateBackward,
} from '../../src/store/slices/calendarSlice';
import { format } from 'date-fns';

const initialState = () => ({
  selectedDate: '2026-03-15',
  viewType: 'month' as const,
  filterMemberIds: [],
  filterLabelIds: [],
});

describe('calendarSlice', () => {
  it('sets selected date', () => {
    const state = calendarReducer(initialState(), setSelectedDate('2026-04-01'));
    expect(state.selectedDate).toBe('2026-04-01');
  });

  it('sets view type', () => {
    const state = calendarReducer(initialState(), setViewType('week'));
    expect(state.viewType).toBe('week');
  });

  it('toggles member filter on and off', () => {
    let state = calendarReducer(initialState(), toggleMemberFilter('m1'));
    expect(state.filterMemberIds).toEqual(['m1']);
    state = calendarReducer(state, toggleMemberFilter('m2'));
    expect(state.filterMemberIds).toEqual(['m1', 'm2']);
    state = calendarReducer(state, toggleMemberFilter('m1'));
    expect(state.filterMemberIds).toEqual(['m2']);
  });

  it('toggles label filter on and off', () => {
    let state = calendarReducer(initialState(), toggleLabelFilter('l1'));
    expect(state.filterLabelIds).toEqual(['l1']);
    state = calendarReducer(state, toggleLabelFilter('l1'));
    expect(state.filterLabelIds).toEqual([]);
  });

  it('clears all filters', () => {
    const modified = { ...initialState(), filterMemberIds: ['m1'], filterLabelIds: ['l1'] };
    const state = calendarReducer(modified, clearFilters());
    expect(state.filterMemberIds).toEqual([]);
    expect(state.filterLabelIds).toEqual([]);
  });

  it('goToToday sets today', () => {
    const state = calendarReducer(initialState(), goToToday());
    expect(state.selectedDate).toBe(format(new Date(), 'yyyy-MM-dd'));
  });

  it('navigateForward moves by month in month view', () => {
    const state = calendarReducer(initialState(), navigateForward());
    expect(state.selectedDate).toBe('2026-04-15');
  });

  it('navigateBackward moves by month in month view', () => {
    const state = calendarReducer(initialState(), navigateBackward());
    expect(state.selectedDate).toBe('2026-02-15');
  });

  it('navigateForward moves by day in day view', () => {
    const s = { ...initialState(), viewType: 'day' as const };
    const state = calendarReducer(s, navigateForward());
    expect(state.selectedDate).toBe('2026-03-16');
  });

  it('navigateForward moves by week in week view', () => {
    const s = { ...initialState(), viewType: 'week' as const };
    const state = calendarReducer(s, navigateForward());
    expect(state.selectedDate).toBe('2026-03-22');
  });
});
