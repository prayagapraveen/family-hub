import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, SectionList, Pressable, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { PickupsStackParamList } from '../../navigation/types';
import { useAppSelector } from '../../store/hooks';
import { selectMemberNameMap } from '../../store/slices/familySlice';
import { selectSortedPickups } from '../../store/slices/pickupSlice';
import type { PickupTask } from '../../types/pickup';
import { locationLabel } from '../../utils/mapLink';
import { PICKUP_TEMPLATES } from '../../utils/pickupTemplates';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { format, parseISO } from 'date-fns';
import { getDateFnsLocale } from '../../i18n/dateLocale';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type Nav = NativeStackNavigationProp<PickupsStackParamList, 'PickupsMain'>;

const todayIso = () => new Date().toISOString().slice(0, 10);

export default function PickupsListScreen() {
  const { t } = useTranslation();
  const locale = getDateFnsLocale();
  const navigation = useNavigation<Nav>();
  const pickups = useAppSelector(selectSortedPickups);
  const nameMap = useAppSelector(selectMemberNameMap);
  const [filter, setFilter] = useState<'upcoming' | 'all'>('upcoming');

  const sections = useMemo(() => {
    const today = todayIso();
    const rows = filter === 'upcoming' ? pickups.filter((p) => p.status !== 'done' && p.date >= today) : pickups;
    const byDate = new Map<string, PickupTask[]>();
    for (const p of rows) {
      const list = byDate.get(p.date);
      if (list) list.push(p);
      else byDate.set(p.date, [p]);
    }
    return [...byDate.entries()].map(([date, data]) => ({ title: date, data }));
  }, [pickups, filter]);

  const dayHeader = (iso: string) => {
    try {
      return format(parseISO(iso), 'EEE, d MMM yyyy', { locale });
    } catch {
      return iso;
    }
  };

  const renderPickupRow = ({ item }: { item: PickupTask }) => {
    const loc = locationLabel(item.location);
    const done = item.status === 'done';
    return (
      <Pressable style={styles.row} onPress={() => navigation.navigate('PickupDetail', { pickupId: item.id })}>
        <Text style={styles.dirEmoji}>{item.direction === 'drop' ? '↗️' : '↙️'}</Text>
        <View style={styles.rowBody}>
          <Text style={[styles.name, done && styles.nameDone]} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.meta} numberOfLines={1}>
            {item.time ? `${item.time} · ` : ''}{nameMap[item.assigneeMemberId] ?? t('calendar.unknownMember')}
            {loc ? ` · 📍 ${loc}` : ''}
          </Text>
        </View>
        {done ? <Text style={styles.doneTag}>✓</Text> : null}
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={760}>
        <View style={styles.filterRow}>
          {(['upcoming', 'all'] as const).map((f) => (
            <Pressable key={f} style={[styles.filterBtn, filter === f && styles.filterActive]} onPress={() => setFilter(f)}>
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{t(`pickups.filter_${f}`)}</Text>
            </Pressable>
          ))}
        </View>

        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderPickupRow}
          renderSectionHeader={({ section }) => (
            <Text style={styles.sectionHeader}>{dayHeader(section.title)}</Text>
          )}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🚗</Text>
              <Text style={styles.emptyText}>{t('pickups.emptyTitle')}</Text>
              <Text style={styles.emptyHint}>{t('pickups.emptyHint')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tmplRow}>
                {PICKUP_TEMPLATES.map((tmpl) => (
                  <Pressable
                    key={tmpl.key}
                    style={styles.tmplChip}
                    onPress={() => navigation.navigate('AddEditPickup', { template: tmpl.key })}
                  >
                    <Text style={styles.tmplText}>+ {t(tmpl.nameKey, { defaultValue: tmpl.name })}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          }
        />
      </ResponsiveContainer>

      <Pressable style={styles.fab} onPress={() => navigation.navigate('AddEditPickup')} accessibilityLabel={t('pickups.addPickup')} accessibilityRole="button">
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filterRow: { flexDirection: 'row', gap: spacing.xs, padding: spacing.md },
  filterBtn: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: borderRadius.md, backgroundColor: colors.surfaceVariant },
  filterActive: { backgroundColor: colors.primary },
  filterText: { ...typography.subtitle2, color: colors.textSecondary },
  filterTextActive: { color: colors.textOnPrimary },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 96 },
  sectionHeader: { ...typography.overline, color: colors.textMuted, marginTop: spacing.md, marginBottom: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.xs, ...shadows.xs },
  dirEmoji: { fontSize: 16, marginRight: spacing.sm },
  rowBody: { flex: 1 },
  name: { ...typography.subtitle1, color: colors.text },
  nameDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 1 },
  doneTag: { ...typography.subtitle1, color: colors.success ?? colors.primary, marginLeft: spacing.sm },
  empty: { alignItems: 'center', paddingTop: spacing.xxl, gap: spacing.sm },
  emptyEmoji: { fontSize: 40 },
  emptyText: { ...typography.body1, color: colors.textSecondary },
  emptyHint: { ...typography.caption, color: colors.textMuted },
  tmplRow: { gap: spacing.xs, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  tmplChip: { paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: borderRadius.full, backgroundColor: colors.primarySoft },
  tmplText: { ...typography.subtitle2, color: colors.primary },
  fab: { position: 'absolute', bottom: spacing.xl, right: spacing.xl, width: 56, height: 56, borderRadius: borderRadius.full, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', ...shadows.md },
  fabText: { fontSize: 28, color: colors.textOnPrimary, lineHeight: 30, fontWeight: '300' },
});
