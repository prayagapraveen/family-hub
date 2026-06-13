import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  isToday,
  parseISO,
} from 'date-fns';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setSelectedDate } from '../../store/slices/calendarSlice';
import { getDateFnsLocale } from '../../i18n/dateLocale';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

interface MonthViewProps {
  onDayPress?: (date: string) => void;
}

export default function MonthView({ onDayPress }: MonthViewProps) {
  const dispatch = useAppDispatch();
  const locale = getDateFnsLocale();
  const { selectedDate, filterMemberIds } = useAppSelector((state) => state.calendar);
  const eventsByDate = useAppSelector((state) => state.events.eventsByDate);
  const events = useAppSelector((state) => state.events.events);

  const dateObj = parseISO(selectedDate);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(dateObj);
    const monthEnd = endOfMonth(dateObj);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: calStart, end: calEnd });
  }, [selectedDate]);

  const hasEventsOnDay = (day: Date): boolean => {
    const key = format(day, 'yyyy-MM-dd');
    const eventIds = eventsByDate[key];
    if (!eventIds || eventIds.length === 0) return false;
    if (filterMemberIds.length === 0) return true;
    return eventIds.some((id) => {
      const ev = events[id];
      return ev && filterMemberIds.includes(ev.familyMemberId);
    });
  };

  const handleDayPress = (day: Date) => {
    const iso = format(day, 'yyyy-MM-dd');
    if (onDayPress) {
      onDayPress(iso);
    } else {
      dispatch(setSelectedDate(iso));
    }
  };

  // Header names derived from the first week of the grid so they stay aligned
  // with the columns and follow the active language.
  const dayNames = calendarDays.slice(0, 7).map((d) => format(d, 'EEE', { locale }));

  return (
    <View style={styles.container}>
      {/* Day name headers */}
      <View style={styles.headerRow}>
        {dayNames.map((name, i) => (
          <View key={i} style={styles.headerCell}>
            <Text style={styles.headerText}>{name}</Text>
          </View>
        ))}
      </View>

      {/* Calendar grid */}
      <View style={styles.grid}>
        {calendarDays.map((day, index) => {
          const inMonth = isSameMonth(day, dateObj);
          const selected = isSameDay(day, dateObj);
          const today = isToday(day);
          const hasEvents = hasEventsOnDay(day);

          return (
            <TouchableOpacity
              key={index}
              style={[styles.dayCell, selected && styles.selectedCell]}
              onPress={() => handleDayPress(day)}
              accessibilityLabel={format(day, 'EEEE, MMMM d', { locale })}
            >
              <Text
                style={[
                  styles.dayText,
                  !inMonth && styles.outsideMonth,
                  today && styles.todayText,
                  selected && styles.selectedText,
                ]}
              >
                {format(day, 'd')}
              </Text>
              {hasEvents && (
                <View style={[styles.dot, selected && styles.selectedDot]} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.sm },
  headerRow: { flexDirection: 'row', marginBottom: spacing.xs },
  headerCell: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs },
  headerText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.28%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center', borderRadius: 20 },
  selectedCell: { backgroundColor: colors.primary },
  dayText: { fontSize: 14, color: colors.text },
  outsideMonth: { color: colors.textDisabled },
  todayText: { fontWeight: '700', color: colors.primary },
  selectedText: { color: colors.textOnPrimary, fontWeight: '700' },
  dot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.primary, marginTop: 2 },
  selectedDot: { backgroundColor: colors.textOnPrimary },
});
