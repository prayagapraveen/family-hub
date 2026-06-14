import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, SectionList, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { CalendarStackParamList } from '../../navigation/types';
import { useAppSelector } from '../../store/hooks';
import {
  format,
  parseISO,
  isSameDay,
  isToday,
  isTomorrow,
  addDays,
} from 'date-fns';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../components/EmptyState';
import Button from '../../components/common/Button';
import { getDateFnsLocale } from '../../i18n/dateLocale';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';
import { resolveAttendee } from '../../utils/attendees';
import { selectSortedPickups } from '../../store/slices/pickupSlice';
import { locationLabel } from '../../utils/mapLink';

type ListNav = NativeStackNavigationProp<CalendarStackParamList>;

interface ListViewProps {
  onAddPress?: () => void;
}

interface PickupRow {
  id: string;
  name: string;
  assigneeMemberId: string;
  location: string;
  status: string;
  direction: string;
}

interface RowEvent {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  familyMemberId: string;
  thingsToBring?: string;
  externalAttendee?: string;
  pickup?: PickupRow; // when set, this row is a pickup, not an event
}

interface DateSection {
  title: string;
  date: Date;
  data: RowEvent[];
}

const DEFAULT_RANGE_DAYS = 14;
const RANGE_INCREMENT = 14;

export default function ListView({ onAddPress }: ListViewProps = {}) {
  const { t } = useTranslation();
  const locale = getDateFnsLocale();
  const navigation = useNavigation<ListNav>();
  const events = useAppSelector((state) => state.events.events);
  const eventsByDate = useAppSelector((state) => state.events.eventsByDate);
  const members = useAppSelector((state) => state.family.members);
  const userDisplayName = useAppSelector((state) => state.auth.user?.displayName);
  const filterMemberIds = useAppSelector((state) => state.calendar.filterMemberIds);
  const pickups = useAppSelector(selectSortedPickups);

  const [rangeDays, setRangeDays] = useState(DEFAULT_RANGE_DAYS);

  const formatDateHeader = (d: Date): string => {
    if (isToday(d)) return t('calendar.today');
    if (isTomorrow(d)) return t('calendar.tomorrow');
    return format(d, 'EEE, MMM d', { locale });
  };

  const sections = useMemo<DateSection[]>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const out: DateSection[] = [];

    for (let i = 0; i < rangeDays; i++) {
      const day = addDays(today, i);
      const key = format(day, 'yyyy-MM-dd');
      const ids = eventsByDate[key] || [];
      const dayEvents: RowEvent[] = ids
        .map((id) => events[id])
        .filter((e): e is NonNullable<typeof e> => Boolean(e))
        .filter((e) => filterMemberIds.length === 0 || filterMemberIds.includes(e.familyMemberId))
        .map((e) => ({
          id: e.id,
          title: e.title,
          startTime: e.startTime,
          endTime: e.endTime,
          familyMemberId: e.familyMemberId,
          thingsToBring: (e as { thingsToBring?: string }).thingsToBring,
          externalAttendee: (e as { externalAttendee?: string }).externalAttendee,
        }));

      // Merge pickups scheduled this day (respecting the member filter on the assignee).
      const dayPickups: RowEvent[] = pickups
        .filter((p) => p.date === key)
        .filter((p) => filterMemberIds.length === 0 || filterMemberIds.includes(p.assigneeMemberId))
        .map((p) => ({
          id: `pickup:${p.id}`,
          title: p.name,
          startTime: `${p.date}T${p.time || '00:00'}:00`,
          endTime: `${p.date}T${p.time || '00:00'}:00`,
          familyMemberId: p.assigneeMemberId,
          pickup: {
            id: p.id,
            name: p.name,
            assigneeMemberId: p.assigneeMemberId,
            location: locationLabel(p.location),
            status: p.status,
            direction: p.direction,
          },
        }));

      const dayRows = [...dayEvents, ...dayPickups].sort(
        (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
      );
      if (dayRows.length > 0) {
        out.push({ title: formatDateHeader(day), date: day, data: dayRows });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventsByDate, events, pickups, filterMemberIds, rangeDays, locale]);

  const handleRowPress = (eventId: string) => {
    navigation.navigate('EventDetail', { eventId });
  };

  if (sections.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState
          title={t('calendar.nothingInDays', { count: rangeDays })}
          message={t('calendar.extendRangeMessage')}
          actionLabel={t('calendar.addAppointment')}
          onAction={() => onAddPress?.()}
        />
        <View style={styles.emptyFooter}>
          <Button
            title={t('calendar.showMoreDays')}
            variant="outline"
            onPress={() => setRangeDays((r) => r + RANGE_INCREMENT)}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <Pressable
            onPress={() => onAddPress?.()}
            style={({ hovered }: { hovered?: boolean }) => [
              styles.addRow,
              hovered && styles.addRowHover,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('calendar.addAppointment')}
          >
            <Text style={styles.addRowPlus}>+</Text>
            <Text style={styles.addRowText}>{t('calendar.addAppointment')}</Text>
          </Pressable>
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>{section.title}</Text>
          </View>
        )}
        renderItem={({ item, section }) => {
          const attendee = resolveAttendee(
            item.familyMemberId,
            members,
            userDisplayName,
            (item as { attendeeNameSnapshot?: string }).attendeeNameSnapshot,
          );
          const start = new Date(item.startTime);
          const sameDayAsHeader = isSameDay(start, section.date);

          // Pickup row variant (badged, tap → pickup detail).
          if (item.pickup) {
            const p = item.pickup;
            const done = p.status === 'done';
            return (
              <Pressable
                onPress={() => navigation.navigate('PickupDetail', { pickupId: p.id })}
                style={({ hovered }: { hovered?: boolean }) => [styles.row, hovered && styles.rowHover]}
                accessibilityRole="button"
                accessibilityLabel={`${p.name} · ${attendee.name}`}
              >
                <View style={styles.timeCol}>
                  <Text style={styles.timeText}>{p.direction === 'drop' ? '↗️' : '↙️'} {sameDayAsHeader ? format(start, 'h:mm a', { locale }) : format(start, 'MMM d', { locale })}</Text>
                </View>
                <View style={styles.bodyCol}>
                  <Text style={[styles.title, done && { color: colors.textMuted, textDecorationLine: 'line-through' }]} numberOfLines={1}>
                    {t('pickups.rowBadge')} · {p.name}
                  </Text>
                  <Text style={styles.memberName} numberOfLines={1}>
                    {attendee.name}{p.location ? ` · 📍 ${p.location}` : ''}
                  </Text>
                </View>
              </Pressable>
            );
          }

          return (
            <Pressable
              onPress={() => handleRowPress(item.id)}
              style={({ hovered }: { hovered?: boolean }) => [
                styles.row,
                hovered && styles.rowHover,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${item.title} · ${attendee.name}`}
            >
              <View style={styles.timeCol}>
                <Text style={styles.timeText}>
                  {sameDayAsHeader ? format(start, 'h:mm a', { locale }) : format(start, 'MMM d, h:mm a', { locale })}
                </Text>
              </View>
              <View style={styles.bodyCol}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title}
                </Text>
                <View style={styles.memberRow}>
                  {attendee.emoji ? (
                    <Text style={styles.memberEmoji}>{attendee.emoji}</Text>
                  ) : (
                    <View style={[styles.memberDot, { backgroundColor: attendee.color }]} />
                  )}
                  <Text style={styles.memberName}>
                    {attendee.name}
                    {item.externalAttendee ? ` · ${t('calendar.forExternal', { name: item.externalAttendee })}` : ''}
                  </Text>
                </View>
                {item.thingsToBring ? (
                  <Text style={styles.bringBadge} numberOfLines={1}>
                    📋 {item.thingsToBring}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        }}
        ListFooterComponent={
          <View style={styles.footer}>
            <Button
              title={t('calendar.showMoreDays')}
              variant="outline"
              onPress={() => setRangeDays((r) => r + RANGE_INCREMENT)}
            />
          </View>
        }
        stickySectionHeadersEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.xs },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
    minHeight: 44,
  },
  addRowHover: { backgroundColor: colors.primarySoft, opacity: 0.8 },
  addRowPlus: { fontSize: 20, fontWeight: '600', color: colors.primary },
  addRowText: { ...typography.subtitle2, color: colors.primary },
  sectionHeader: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  sectionHeaderText: { ...typography.overline, color: colors.textMuted },
  row: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.xs,
    ...shadows.xs,
  },
  rowHover: { backgroundColor: colors.surfaceHover, borderColor: colors.borderStrong },
  timeCol: { width: 90, justifyContent: 'center' },
  timeText: { ...typography.subtitle2, color: colors.textSecondary },
  bodyCol: { flex: 1, justifyContent: 'center', gap: 2 },
  title: { ...typography.subtitle1, color: colors.text },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: 2 },
  memberEmoji: { fontSize: 16 },
  memberDot: { width: 10, height: 10, borderRadius: 5 },
  memberName: { ...typography.caption, color: colors.textSecondary },
  bringBadge: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    backgroundColor: colors.surfaceVariant,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  footer: { marginTop: spacing.lg, alignItems: 'center' },
  emptyFooter: { padding: spacing.lg, alignItems: 'center' },
});
