import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setLanguage as applyI18nLanguage, type Language } from '../../i18n';

interface SettingsState {
  notifications: {
    dailySummaryEnabled: boolean;
    dailySummaryTime: string;
    eventReminderMinutes: number;
    pushEnabled: boolean;
  };
  theme: {
    mode: 'light' | 'dark' | 'system';
    accentColor: string;
  };
  defaultCalendarView: 'day' | 'week' | 'month';
  language: Language | null; // null = follow the device locale
  translateBillItems: boolean; // Phase B: show dictionary translations of scanned item names
  isLoading: boolean;
}

const initialState: SettingsState = {
  notifications: {
    dailySummaryEnabled: true,
    dailySummaryTime: '20:30',
    eventReminderMinutes: 60,
    pushEnabled: true,
  },
  theme: { mode: 'system', accentColor: '#1976D2' },
  defaultCalendarView: 'month',
  language: null,
  translateBillItems: false,
  isLoading: false,
};

const SETTINGS_KEY = '@family_hub_settings';

export const loadPreferences = createAsyncThunk('settings/load', async () => {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  return raw ? JSON.parse(raw) : null;
});

export const updateNotificationPrefs = createAsyncThunk(
  'settings/updateNotifications',
  async (prefs: Partial<SettingsState['notifications']>, { getState }) => {
    const state = (getState() as any).settings as SettingsState;
    const updated = { ...state.notifications, ...prefs };
    const full = { ...state, notifications: updated };
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(full));
    return updated;
  },
);

export const updateTheme = createAsyncThunk(
  'settings/updateTheme',
  async (theme: Partial<SettingsState['theme']>, { getState }) => {
    const state = (getState() as any).settings as SettingsState;
    const updated = { ...state.theme, ...theme };
    const full = { ...state, theme: updated };
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(full));
    return updated;
  },
);

export const updateTranslateBillItems = createAsyncThunk(
  'settings/updateTranslateBillItems',
  async (enabled: boolean, { getState }) => {
    const state = (getState() as any).settings as SettingsState;
    const full = { ...state, translateBillItems: enabled };
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(full));
    return enabled;
  },
);

export const updateLanguage = createAsyncThunk(
  'settings/updateLanguage',
  async (language: Language, { getState }) => {
    // Apply to i18n first so the UI re-renders immediately, even if persistence
    // is slow or fails (e.g. localStorage disabled in the browser).
    applyI18nLanguage(language);
    const state = (getState() as any).settings as SettingsState;
    const full = { ...state, language };
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(full));
    return language;
  },
);

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    updateDefaultView: (state, action: PayloadAction<'day' | 'week' | 'month'>) => {
      state.defaultCalendarView = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadPreferences.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(loadPreferences.fulfilled, (state, action) => {
        state.isLoading = false;
        if (action.payload) {
          state.notifications = action.payload.notifications || state.notifications;
          state.theme = action.payload.theme || state.theme;
          state.defaultCalendarView =
            action.payload.defaultCalendarView || state.defaultCalendarView;
          if (action.payload.language) state.language = action.payload.language;
          if (typeof action.payload.translateBillItems === 'boolean')
            state.translateBillItems = action.payload.translateBillItems;
        }
      })
      .addCase(updateNotificationPrefs.fulfilled, (state, action) => {
        state.notifications = action.payload;
      })
      .addCase(updateTheme.fulfilled, (state, action) => {
        state.theme = action.payload;
      })
      .addCase(updateLanguage.fulfilled, (state, action) => {
        state.language = action.payload;
      })
      .addCase(updateTranslateBillItems.fulfilled, (state, action) => {
        state.translateBillItems = action.payload;
      });
  },
});

export const { updateDefaultView } = settingsSlice.actions;
export default settingsSlice.reducer;
