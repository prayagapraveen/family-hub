import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '../../store/hooks';
import { selectMembers, selectMemberNameMap } from '../../store/slices/familySlice';
import { selectChoreCompletions } from '../../store/slices/choreSlice';
import { filterByWindow } from '../../utils/leaderboard';
import { fairnessByMember, detectImbalance } from '../../utils/choreFairness';
import { CHORE_CATEGORIES } from '../../types/chore';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

export default function FairnessScreen() {
  const { t } = useTranslation();
  const completions = useAppSelector(selectChoreCompletions);
  const members = useAppSelector(selectMembers);
  const nameMap = useAppSelector(selectMemberNameMap);

  const todayIso = new Date().toISOString().slice(0, 10);
  const weekly = useMemo(() => filterByWindow(completions, 'week', todayIso), [completions, todayIso]);
  const rows = useMemo(() => fairnessByMember(weekly), [weekly]);
  const total = weekly.reduce((s, c) => s + c.points, 0);
  const imbalance = useMemo(
    () => detectImbalance(weekly, members.filter((m) => m.uid || true).length),
    [weekly, members],
  );

  const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100));

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={620}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.heading}>{t('chores.thisWeek')}</Text>

          {imbalance.imbalanced && imbalance.topMemberId ? (
            <View style={styles.banner}>
              <Text style={styles.bannerText}>
                {t('chores.imbalance', { name: nameMap[imbalance.topMemberId] ?? '', pct: Math.round(imbalance.topShare * 100) })}
              </Text>
            </View>
          ) : null}

          {rows.length === 0 ? <Text style={styles.empty}>{t('chores.noPointsYet')}</Text> : null}

          {rows.map((r) => (
            <View key={r.memberId} style={styles.card}>
              <View style={styles.cardHead}>
                <Text style={styles.name}>{nameMap[r.memberId] ?? t('calendar.unknownMember')}</Text>
                <Text style={styles.share}>{pct(r.total)}%</Text>
              </View>
              {CHORE_CATEGORIES.map((c) => (
                <View key={c} style={styles.catRow}>
                  <Text style={styles.catName}>{t(`chores.category_${c}`)}</Text>
                  <Text style={styles.catVal}>{r.byCategory[c]} {t('chores.pts')}</Text>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  heading: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  banner: { backgroundColor: colors.primarySoft, borderRadius: borderRadius.md, padding: spacing.md, marginBottom: spacing.md },
  bannerText: { ...typography.body2, color: colors.primary },
  empty: { ...typography.body1, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.sm, ...shadows.xs },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  name: { ...typography.subtitle1, color: colors.text },
  share: { ...typography.h3, color: colors.primary, fontWeight: '800' },
  catRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  catName: { ...typography.caption, color: colors.textSecondary },
  catVal: { ...typography.caption, color: colors.text },
});
