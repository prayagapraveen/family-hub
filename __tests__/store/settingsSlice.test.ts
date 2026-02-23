jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

import settingsReducer, {
  updateDefaultView,
} from '../../src/store/slices/settingsSlice';

const initialState = {
  notifications: {
    dailySummaryEnabled: true,
    dailySummaryTime: '20:30',
    eventReminderMinutes: 60,
    pushEnabled: true,
  },
  theme: { mode: 'system' as const, accentColor: '#1976D2' },
  defaultCalendarView: 'month' as const,
  isLoading: false,
};

describe('settingsSlice', () => {
  it('updates default calendar view', () => {
    const state = settingsReducer(initialState, updateDefaultView('week'));
    expect(state.defaultCalendarView).toBe('week');
  });

  it('preserves other state when updating view', () => {
    const state = settingsReducer(initialState, updateDefaultView('day'));
    expect(state.notifications.dailySummaryEnabled).toBe(true);
    expect(state.theme.mode).toBe('system');
  });
});
