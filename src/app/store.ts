import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../store/slices/authSlice';
import eventReducer from '../store/slices/eventSlice';
import familyReducer from '../store/slices/familySlice';
import calendarReducer from '../store/slices/calendarSlice';
import settingsReducer from '../store/slices/settingsSlice';
import labelReducer from '../store/slices/labelSlice';
import titlePresetsReducer from '../store/slices/titlePresetsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    events: eventReducer,
    family: familyReducer,
    calendar: calendarReducer,
    settings: settingsReducer,
    labels: labelReducer,
    titlePresets: titlePresetsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
