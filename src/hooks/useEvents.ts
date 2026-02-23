import { useEffect, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchEventsForDateRange, setEvents } from '../store/slices/eventSlice';
import { eventService } from '../services/firebase/eventService';
import { startOfMonth, endOfMonth, format } from 'date-fns';

export function useEvents() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { selectedDate } = useAppSelector((state) => state.calendar);
  const { events, eventsByDate, isLoading, error } = useAppSelector((state) => state.events);

  // Set up real-time listener for the current month
  useEffect(() => {
    if (!user) return;

    const date = new Date(selectedDate);
    const monthStart = format(startOfMonth(date), 'yyyy-MM-dd');
    const monthEnd = format(endOfMonth(date), 'yyyy-MM-dd');

    const unsubscribe = eventService.onEventsChanged(
      user.uid,
      monthStart,
      monthEnd,
      (updatedEvents) => {
        dispatch(setEvents(updatedEvents as any));
      },
    );

    return unsubscribe;
  }, [user, selectedDate, dispatch]);

  const refreshEvents = useCallback(() => {
    if (!user) return;
    const date = new Date(selectedDate);
    const monthStart = format(startOfMonth(date), 'yyyy-MM-dd');
    const monthEnd = format(endOfMonth(date), 'yyyy-MM-dd');
    dispatch(fetchEventsForDateRange({ userId: user.uid, startDate: monthStart, endDate: monthEnd }));
  }, [user, selectedDate, dispatch]);

  return { events, eventsByDate, isLoading, error, refreshEvents };
}
