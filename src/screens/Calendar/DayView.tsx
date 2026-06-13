import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { CalendarStackParamList } from '../../navigation/types';
import { useAppSelector } from '../../store/hooks';
import { selectEventsForDate } from '../../store/slices/eventSlice';
import { selectMemberNameMap } from '../../store/slices/familySlice';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import EventCard from '../../components/EventCard';
import EmptyState from '../../components/EmptyState';
import { getDateFnsLocale } from '../../i18n/dateLocale';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

type DayNav = NativeStackNavigationProp<CalendarStackParamList>;

interface DayViewProps {
  onAddPress?: () => void;
}

export default function DayView({ onAddPress }: DayViewProps = {}) {
  const { t } = useTranslation();
  const locale = getDateFnsLocale();
  const navigation = useNavigation<DayNav>();
  const { selectedDate, filterMemberIds } = useAppSelector((state) => state.calendar);
  const allEvents = useAppSelector((state) => selectEventsForDate(state, selectedDate));
  const memberNameMap = useAppSelector(selectMemberNameMap);
  const members = useAppSelector((state) => state.family.members);

  const events = useMemo(() => {
    let filtered = allEvents;
    if (filterMemberIds.length > 0) {
      filtered = filtered.filter((e) => filterMemberIds.includes(e.familyMemberId));
    }
    return [...filtered].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
    );
  }, [allEvents, filterMemberIds]);

  const getMemberColor = (memberId: string) => {
    const member = members.find((m) => m.id === memberId);
    return member?.avatarColor || colors.primary;
  };

  const dateObj = parseISO(selectedDate);

  if (events.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.dateHeader}>{format(dateObj, 'EEEE, MMMM d, yyyy', { locale })}</Text>
        <EmptyState
          title={t('calendar.noEvents')}
          message={t('calendar.noEventsMessage')}
          actionLabel={t('calendar.addAppointment')}
          onAction={() =>
            onAddPress
              ? onAddPress()
              : navigation.navigate('CreateEvent', { date: selectedDate })
          }
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.dateHeader}>{format(dateObj, 'EEEE, MMMM d, yyyy', { locale })}</Text>
      <Text style={styles.eventCount}>{t('calendar.events', { count: events.length })}</Text>

      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <EventCard
            event={item}
            memberName={memberNameMap[item.familyMemberId] || t('calendar.unknownMember')}
            memberColor={getMemberColor(item.familyMemberId)}
            onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  dateHeader: { fontSize: 16, fontWeight: '600', color: colors.text, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  eventCount: { fontSize: 13, color: colors.textSecondary, paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xxl },
});
