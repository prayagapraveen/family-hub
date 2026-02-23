import {
  format, parseISO, isToday as fnsIsToday, isSameDay as fnsIsSameDay,
  startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval,
  addHours as fnsAddHours, subHours as fnsSubHours, areIntervalsOverlapping,
} from 'date-fns';

export function formatEventTime(startTime: string, endTime: string): string {
  return `${format(parseISO(startTime), 'h:mm a')} - ${format(parseISO(endTime), 'h:mm a')}`;
}

export function formatDate(date: string): string {
  return format(parseISO(date), 'EEE, MMM d');
}

export function formatFullDate(date: string): string {
  return format(parseISO(date), 'EEEE, MMMM d, yyyy');
}

export function isToday(date: string): boolean {
  return fnsIsToday(parseISO(date));
}

export function isSameDay(date1: string, date2: string): boolean {
  return fnsIsSameDay(parseISO(date1), parseISO(date2));
}

export function getWeekDates(date: string): string[] {
  const d = parseISO(date);
  return eachDayOfInterval({
    start: startOfWeek(d, { weekStartsOn: 0 }),
    end: endOfWeek(d, { weekStartsOn: 0 }),
  }).map((day) => toISODate(day));
}

export function getMonthDates(date: string): string[] {
  const d = parseISO(date);
  return eachDayOfInterval({
    start: startOfMonth(d),
    end: endOfMonth(d),
  }).map((day) => toISODate(day));
}

export function addHours(date: string, hours: number): string {
  return fnsAddHours(parseISO(date), hours).toISOString();
}

export function subtractHours(date: string, hours: number): string {
  return fnsSubHours(parseISO(date), hours).toISOString();
}

export function isWithinWindow(
  eventStart: string, eventEnd: string,
  windowStart: string, windowEnd: string,
): boolean {
  return areIntervalsOverlapping(
    { start: parseISO(eventStart), end: parseISO(eventEnd) },
    { start: parseISO(windowStart), end: parseISO(windowEnd) },
  );
}

export function getConflictWindow(startTime: string, endTime: string) {
  return {
    windowStart: subtractHours(startTime, 1),
    windowEnd: addHours(endTime, 1),
  };
}

export function toISODate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function toISODateTime(date: Date): string {
  return date.toISOString();
}
