import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { trendStats, scale01 } from '../../utils/healthStats';
import type { HealthEntry } from '../../types/health';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

// Dependency-free weight "trend": scaled columns per reading + min/max/Δ.
export default function TrendChart({ entries, unit }: { entries: HealthEntry[]; unit: string }) {
  const { t } = useTranslation();
  const stats = trendStats(entries);
  if (stats.count === 0 || stats.min == null || stats.max == null) {
    return <Text style={styles.empty}>{t('health.noData')}</Text>;
  }
  const sorted = entries.slice().sort((a, b) => a.at.localeCompare(b.at));
  const arrow = stats.direction === 'up' ? '▲' : stats.direction === 'down' ? '▼' : '–';
  const deltaColor = stats.direction === 'up' ? '#EF4444' : stats.direction === 'down' ? '#22C55E' : colors.textMuted;

  return (
    <View>
      <View style={styles.statsRow}>
        <Text style={styles.latest}>{stats.last} {unit}</Text>
        <Text style={[styles.delta, { color: deltaColor }]}>{arrow} {Math.abs(stats.delta ?? 0)} {unit}</Text>
      </View>
      <View style={styles.bars}>
        {sorted.map((e, i) => {
          const h = 8 + scale01(e.value, stats.min as number, stats.max as number) * 64; // 8..72px
          return <View key={i} style={[styles.bar, { height: h }]} />;
        })}
      </View>
      <View style={styles.minmax}>
        <Text style={styles.minmaxText}>{t('health.min')} {stats.min} {unit}</Text>
        <Text style={styles.minmaxText}>{t('health.max')} {stats.max} {unit}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { ...typography.body2, color: colors.textMuted, paddingVertical: spacing.md },
  statsRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: spacing.sm },
  latest: { ...typography.h2, color: colors.text },
  delta: { ...typography.subtitle2, fontWeight: '700' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 76 },
  bar: { flex: 1, minWidth: 4, maxWidth: 18, backgroundColor: colors.primary, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  minmax: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  minmaxText: { ...typography.caption, color: colors.textSecondary },
});
