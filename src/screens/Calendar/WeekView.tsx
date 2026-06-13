import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { startOfWeek, addDays, format, isSameDay, isToday, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setSelectedDate } from '../../store/slices/calendarSlice';
import { selectEventsForDate } from '../../store/slices/eventSlice';
import { getDateFnsLocale } from '../../i18n/dateLocale';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

interface WeekViewProps {
  onDayPress?: (date: string) => void;
}

export default function WeekView({ onDayPress }: WeekViewProps) {
  const { t } = useTranslation();
  const locale = getDateFnsLocale();
  const dispatch = useAppDispatch();
  const { selectedDate } = useAppSelector((state) => state.calendar);
  const dateObj = parseISO(selectedDate);
  const eventsByDate = useAppSelector((state) => state.events.eventsByDate);
  const allEvents = useAppSelector((state) => state.events.events);
  const members = useAppSelector((state) => state.family.members);

  const weekDays = useMemo(() => {
    const start = startOfWeek(dateObj);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [selectedDate]);

  const getMemberColor = (memberId: string) => {
    const member = members.find((m) => m.id === memberId);
    return member?.avatarColor || colors.primary;
  };

  const handleDayPress = (day: Date) => {
    const iso = format(day, 'yyyy-MM-dd');
    if (onDayPress) {
      onDayPress(iso);
    } else {
      dispatch(setSelectedDate(iso));
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.weekRow}>
        {weekDays.map((day) => {
          const key = format(day, 'yyyy-MM-dd');
          const today = isToday(day);
          const selected = isSameDay(day, dateObj);
          const dayEventIds = eventsByDate[key] || [];
          const dayEvents = dayEventIds.map((id) => allEvents[id]).filter(Boolean);

          return (
            <TouchableOpacity
              key={key}
              style={[styles.dayColumn, selected && styles.selectedColumn]}
              onPress={() => handleDayPress(day)}
              accessibilityLabel={format(day, 'EEEE, MMMM d', { locale })}
            >
              <Text style={[styles.dayName, today && styles.todayLabel]}>
                {format(day, 'EEE', { locale })}
              </Text>
              <View style={[styles.dateCircle, today && styles.todayCircle, selected && styles.selectedCircle]}>
                <Text style={[styles.dateNum, today && styles.todayNum, selected && styles.selectedNum]}>
                  {format(day, 'd')}
                </Text>
              </View>

              <View style={styles.eventsArea}>
                {dayEvents.slice(0, 4).map((ev) => (
                  <View
                    key={ev.id}
                    style={[styles.eventChip, { backgroundColor: getMemberColor(ev.familyMemberId) + '22', borderLeftColor: getMemberColor(ev.familyMemberId) }]}
                  >
                    <Text style={styles.eventChipText} numberOfLines={1}>
                      {ev.title}
                    </Text>
                    <Text style={styles.eventChipTime}>
                      {format(new Date(ev.startTime), 'h:mm a', { locale })}
                    </Text>
                  </View>
                ))}
                {dayEvents.length > 4 && (
                  <Text style={styles.moreText}>{t('calendar.more', { count: dayEvents.length - 4 })}</Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  weekRow: { flexDirection: 'row', flex: 1, paddingHorizontal: spacing.xs },
  dayColumn: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs, minHeight: 400, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.border },
  selectedColumn: { backgroundColor: colors.primaryLight + '15' },
  dayName: { fontSize: 11, fontWeight: '500', color: colors.textSecondary, textTransform: 'uppercase' },
  todayLabel: { color: colors.primary },
  dateCircle: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginVertical: 4 },
  todayCircle: { backgroundColor: colors.primary },
  selectedCircle: { borderWidth: 2, borderColor: colors.primary },
  dateNum: { fontSize: 13, fontWeight: '500', color: colors.text },
  todayNum: { color: colors.textOnPrimary, fontWeight: '700' },
  selectedNum: { color: colors.primary, fontWeight: '700' },
  eventsArea: { width: '100%', paddingHorizontal: 2 },
  eventChip: { borderLeftWidth: 2, borderRadius: 3, paddingHorizontal: 3, paddingVertical: 2, marginBottom: 2 },
  eventChipText: { fontSize: 10, fontWeight: '500', color: colors.text },
  eventChipTime: { fontSize: 9, color: colors.textSecondary },
  moreText: { fontSize: 10, color: colors.textSecondary, textAlign: 'center', marginTop: 2 },
});
