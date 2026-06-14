import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { CalendarStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  setSelectedDate,
  setViewType,
  navigateForward,
  navigateBackward,
  goToToday,
} from '../../store/slices/calendarSlice';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { getDateFnsLocale } from '../../i18n/dateLocale';
import MonthView from './MonthView';
import WeekView from './WeekView';
import DayView from './DayView';
import ListView from './ListView';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { QuickAddEventModal } from '../../components/QuickAddEventModal';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type CalendarNav = NativeStackNavigationProp<CalendarStackParamList, 'CalendarMain'>;
type ViewType = 'day' | 'week' | 'month' | 'list';
const VIEW_TABS: ViewType[] = ['day', 'week', 'month', 'list'];

export default function CalendarScreen() {
  const { t } = useTranslation();
  const locale = getDateFnsLocale();
  const navigation = useNavigation<CalendarNav>();
  const dispatch = useAppDispatch();
  const { selectedDate, viewType } = useAppSelector((state) => state.calendar);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddDate, setQuickAddDate] = useState<string | undefined>();
  const [quickAddStartTime, setQuickAddStartTime] = useState<Date | undefined>();

  const dateObj = parseISO(selectedDate);
  const headerTitle =
    viewType === 'day'
      ? format(dateObj, 'EEEE, MMM d, yyyy', { locale })
      : viewType === 'week'
        ? t('calendar.weekOf', { date: format(dateObj, 'MMM d, yyyy', { locale }) })
        : viewType === 'list'
          ? t('calendar.upcoming')
          : format(dateObj, 'MMMM yyyy', { locale });

  const tabLabel = (tab: ViewType) =>
    t(`calendar.tab${tab.charAt(0).toUpperCase() + tab.slice(1)}`);

  const openQuickAdd = useCallback((date?: string, startTime?: Date) => {
    setQuickAddDate(date);
    setQuickAddStartTime(startTime);
    setQuickAddOpen(true);
  }, []);

  const handleDayPress = useCallback(
    (date: string) => {
      dispatch(setSelectedDate(date));
      openQuickAdd(date);
    },
    [dispatch, openQuickAdd],
  );

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={1100}>
        <View style={styles.navHeader}>
          <TouchableOpacity onPress={() => dispatch(navigateBackward())} style={styles.navBtn} accessibilityLabel={t('calendar.prev')}>
            <Text style={styles.navArrow}>{'<'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => dispatch(goToToday())} style={styles.titleBtn}>
            <Text style={styles.headerTitle}>{headerTitle}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => dispatch(navigateForward())} style={styles.navBtn} accessibilityLabel={t('calendar.next')}>
            <Text style={styles.navArrow}>{'>'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabBar}>
          {VIEW_TABS.map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, viewType === tab && styles.activeTab]}
              onPress={() => dispatch(setViewType(tab))}
              accessibilityLabel={t('calendar.viewA11y', { view: tabLabel(tab) })}
            >
              <Text style={[styles.tabText, viewType === tab && styles.activeTabText]}>
                {tabLabel(tab)}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.pickupsBtn} onPress={() => navigation.navigate('Pickups')} accessibilityLabel={t('pickups.title')}>
            <Text style={styles.pickupsText}>🚗 {t('pickups.title')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.todayBtn} onPress={() => dispatch(goToToday())}>
            <Text style={styles.todayText}>{t('calendar.today')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {viewType === 'month' && <MonthView onDayPress={handleDayPress} />}
          {viewType === 'week' && <WeekView onDayPress={handleDayPress} />}
          {viewType === 'day' && <DayView onAddPress={() => openQuickAdd(selectedDate)} />}
          {viewType === 'list' && <ListView onAddPress={() => openQuickAdd()} />}
        </View>
      </ResponsiveContainer>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => openQuickAdd(selectedDate)}
        accessibilityLabel={t('event.createEvent')}
        accessibilityRole="button"
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <QuickAddEventModal
        visible={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        initialDate={quickAddDate}
        initialStartTime={quickAddStartTime}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  navHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  navBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', borderRadius: borderRadius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  navArrow: { fontSize: 18, fontWeight: '600', color: colors.text },
  titleBtn: { flex: 1, alignItems: 'center' },
  headerTitle: { ...typography.h3, color: colors.text },
  tabBar: { flexDirection: 'row', paddingHorizontal: spacing.lg, paddingBottom: spacing.md, alignItems: 'center', gap: spacing.xs },
  tab: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  activeTab: { backgroundColor: colors.primary },
  tabText: { ...typography.subtitle2, color: colors.textSecondary },
  activeTabText: { color: colors.textOnPrimary },
  pickupsBtn: { marginLeft: 'auto', paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  pickupsText: { ...typography.subtitle2, color: colors.primary },
  todayBtn: { marginLeft: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  todayText: { ...typography.subtitle2, color: colors.primary },
  content: { flex: 1 },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.md,
  },
  fabText: { fontSize: 28, color: colors.textOnPrimary, lineHeight: 30, fontWeight: '300' },
});
