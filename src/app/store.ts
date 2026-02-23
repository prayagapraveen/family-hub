import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../store/slices/authSlice';
import eventReducer from '../store/slices/eventSlice';
import familyReducer from '../store/slices/familySlice';
import calendarReducer from '../store/slices/calendarSlice';
import settingsReducer from '../store/slices/settingsSlice';
import labelReducer from '../store/slices/labelSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    events: eventReducer,
    family: familyReducer,
    calendar: calendarReducer,
    settings: settingsReducer,
    labels: labelReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
