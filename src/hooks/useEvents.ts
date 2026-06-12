import { useEffect, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchEventsForDateRange, setEvents } from '../store/slices/eventSlice';
import { selectFamilyId } from '../store/slices/familySlice';
import { eventService } from '../services/firebase/eventService';
import { startOfMonth, endOfMonth, format } from 'date-fns';

export function useEvents() {
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const { selectedDate } = useAppSelector((state) => state.calendar);
  const { events, eventsByDate, isLoading, error } = useAppSelector((state) => state.events);

  // Set up real-time listener for the current month
  useEffect(() => {
    if (!familyId) return;

    const date = new Date(selectedDate);
    const monthStart = format(startOfMonth(date), 'yyyy-MM-dd');
    const monthEnd = format(endOfMonth(date), 'yyyy-MM-dd');

    const unsubscribe = eventService.onEventsChanged(
      familyId,
      monthStart,
      monthEnd,
      (updatedEvents) => {
        dispatch(setEvents(updatedEvents as any));
      },
    );

    return unsubscribe;
  }, [familyId, selectedDate, dispatch]);

  const refreshEvents = useCallback(() => {
    if (!familyId) return;
    const date = new Date(selectedDate);
    const monthStart = format(startOfMonth(date), 'yyyy-MM-dd');
    const monthEnd = format(endOfMonth(date), 'yyyy-MM-dd');
    dispatch(fetchEventsForDateRange({ startDate: monthStart, endDate: monthEnd }));
  }, [familyId, selectedDate, dispatch]);

  return { events, eventsByDate, isLoading, error, refreshEvents };
}
