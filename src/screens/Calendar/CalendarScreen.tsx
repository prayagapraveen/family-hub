import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { CalendarStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  setViewType,
  navigateForward,
  navigateBackward,
  goToToday,
} from '../../store/slices/calendarSlice';
import { format, parseISO } from 'date-fns';
import MonthView from './MonthView';
import WeekView from './WeekView';
import DayView from './DayView';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type CalendarNav = NativeStackNavigationProp<CalendarStackParamList, 'CalendarMain'>;
type ViewType = 'day' | 'week' | 'month';
const VIEW_TABS: ViewType[] = ['day', 'week', 'month'];

export default function CalendarScreen() {
  const navigation = useNavigation<CalendarNav>();
  const dispatch = useAppDispatch();
  const { selectedDate, viewType } = useAppSelector((state) => state.calendar);

  const dateObj = parseISO(selectedDate);
  const headerTitle =
    viewType === 'day'
      ? format(dateObj, 'EEEE, MMM d, yyyy')
      : viewType === 'week'
        ? `Week of ${format(dateObj, 'MMM d, yyyy')}`
        : format(dateObj, 'MMMM yyyy');

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={1100}>
      {/* Navigation header */}
      <View style={styles.navHeader}>
        <TouchableOpacity onPress={() => dispatch(navigateBackward())} style={styles.navBtn} accessibilityLabel="Previous">
          <Text style={styles.navArrow}>{'<'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => dispatch(goToToday())} style={styles.titleBtn}>
          <Text style={styles.headerTitle}>{headerTitle}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => dispatch(navigateForward())} style={styles.navBtn} accessibilityLabel="Next">
          <Text style={styles.navArrow}>{'>'}</Text>
        </TouchableOpacity>
      </View>

      {/* View type tabs */}
      <View style={styles.tabBar}>
        {VIEW_TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, viewType === tab && styles.activeTab]}
            onPress={() => dispatch(setViewType(tab))}
            accessibilityLabel={`${tab} view`}
          >
            <Text style={[styles.tabText, viewType === tab && styles.activeTabText]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.todayBtn} onPress={() => dispatch(goToToday())}>
          <Text style={styles.todayText}>Today</Text>
        </TouchableOpacity>
      </View>

      {/* View content */}
      <View style={styles.content}>
        {viewType === 'month' && <MonthView />}
        {viewType === 'week' && <WeekView />}
        {viewType === 'day' && <DayView />}
      </View>
      </ResponsiveContainer>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreateEvent', { date: selectedDate })}
        accessibilityLabel="Create event"
        accessibilityRole="button"
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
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
  todayBtn: { marginLeft: 'auto', paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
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
