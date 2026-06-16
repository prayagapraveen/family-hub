import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

// Dependency-free daily-steps bar chart. `days` oldest → newest.
export default function StepsBar({ days }: { days: { date: string; count: number; label: string }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <View style={styles.wrap}>
      {days.map((d) => {
        const h = 6 + (d.count / max) * 70; // 6..76px
        return (
          <View key={d.date} style={styles.col}>
            <View style={[styles.bar, { height: h, backgroundColor: d.count > 0 ? colors.primary : colors.surfaceVariant }]} />
            <Text style={styles.dayLabel}>{d.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs, height: 96 },
  col: { flex: 1, alignItems: 'center', gap: 2 },
  bar: { width: '70%', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  dayLabel: { ...typography.caption, color: colors.textMuted, fontSize: 10 },
});
