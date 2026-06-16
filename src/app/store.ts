import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../store/slices/authSlice';
import eventReducer from '../store/slices/eventSlice';
import familyReducer from '../store/slices/familySlice';
import calendarReducer from '../store/slices/calendarSlice';
import settingsReducer from '../store/slices/settingsSlice';
import labelReducer from '../store/slices/labelSlice';
import titlePresetsReducer from '../store/slices/titlePresetsSlice';
import shoppingReducer from '../store/slices/shoppingSlice';
import shopsReducer from '../store/slices/shopsSlice';
import billReducer from '../store/slices/billSlice';
import choreReducer from '../store/slices/choreSlice';
import pickupReducer from '../store/slices/pickupSlice';
import wishReducer from '../store/slices/wishSlice';
import healthReducer from '../store/slices/healthSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    events: eventReducer,
    family: familyReducer,
    calendar: calendarReducer,
    settings: settingsReducer,
    labels: labelReducer,
    titlePresets: titlePresetsReducer,
    shopping: shoppingReducer,
    shops: shopsReducer,
    bills: billReducer,
    chores: choreReducer,
    pickups: pickupReducer,
    wishes: wishReducer,
    health: healthReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
