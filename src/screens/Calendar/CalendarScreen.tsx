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
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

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
  navHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  navBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  navArrow: { fontSize: 22, fontWeight: '600', color: colors.primary },
  titleBtn: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  tabBar: { flexDirection: 'row', paddingHorizontal: spacing.md, paddingBottom: spacing.sm, alignItems: 'center' },
  tab: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 16, marginRight: spacing.xs },
  activeTab: { backgroundColor: colors.primary },
  tabText: { fontSize: 14, fontWeight: '500', color: colors.textSecondary },
  activeTabText: { color: colors.textOnPrimary },
  todayBtn: { marginLeft: 'auto', paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  todayText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  content: { flex: 1 },
  fab: { position: 'absolute', bottom: spacing.lg, right: spacing.lg, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 4 },
  fabText: { fontSize: 28, color: colors.textOnPrimary, lineHeight: 30 },
});
