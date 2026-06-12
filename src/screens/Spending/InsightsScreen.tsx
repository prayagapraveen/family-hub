import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useAppSelector } from '../../store/hooks';
import { selectBills } from '../../store/slices/billSlice';
import {
  spendByMonth,
  spendByWeek,
  topCosts,
  topRepeated,
  priceHistory,
  flagHighBills,
} from '../../utils/spendingInsights';
import type { Bill } from '../../types/bill';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { format, parse, parseISO } from 'date-fns';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

const CCY = 'CHF';
const money = (n: number) => `${CCY} ${n.toFixed(2)}`;
const monthLabel = (key: string) => {
  try {
    return format(parse(key, 'yyyy-MM', new Date()), 'MMM yyyy');
  } catch {
    return key;
  }
};
const weekLabel = (key: string) => {
  try {
    return `Week of ${format(parseISO(key), 'd MMM')}`;
  } catch {
    return key;
  }
};
const arrow = (c: 'up' | 'down' | 'same' | null) => (c === 'up' ? '▲' : c === 'down' ? '▼' : '');

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function InsightsScreen() {
  const bills = useAppSelector(selectBills);

  const months = useMemo(() => spendByMonth(bills).slice(0, 6), [bills]);
  const weeks = useMemo(() => spendByWeek(bills).slice(0, 6), [bills]);
  const costs = useMemo(() => topCosts(bills, 5), [bills]);
  const repeated = useMemo(() => topRepeated(bills, 5), [bills]);
  const flags = useMemo(() => flagHighBills(bills), [bills]);
  // Latest price + change per top item (price tracking).
  const latestPrice = useMemo(() => {
    const map: Record<string, { price: number; change: 'up' | 'down' | 'same' | null }> = {};
    for (const it of [...costs, ...repeated]) {
      const hist = priceHistory(bills, it.normalizedName);
      if (hist[0]) map[it.normalizedName] = { price: hist[0].price, change: hist[0].change };
    }
    return map;
  }, [bills, costs, repeated]);

  if (bills.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>No bills yet — scan a paid receipt to see insights.</Text>
      </View>
    );
  }

  const itemRow = (it: { name: string; normalizedName: string; total: number; count: number }, rightTop: string) => {
    const lp = latestPrice[it.normalizedName];
    return (
      <View key={it.normalizedName} style={styles.itemRow}>
        <Text style={styles.itemName} numberOfLines={1}>{it.name}</Text>
        <View style={styles.itemRight}>
          <Text style={styles.itemValue}>{rightTop}</Text>
          {lp ? (
            <Text style={[styles.itemSub, lp.change === 'up' ? styles.up : lp.change === 'down' ? styles.down : undefined]}>
              {money(lp.price)} {arrow(lp.change)}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={760}>
        <ScrollView contentContainerStyle={styles.content}>
          <Card title="Spend by month">
            {months.map((m) => (
              <View key={m.key} style={styles.spendRow}>
                <Text style={styles.spendLabel}>{monthLabel(m.key)}</Text>
                <Text style={styles.spendValue}>{money(m.total)}</Text>
              </View>
            ))}
          </Card>

          <Card title="Spend by week">
            {weeks.map((w) => (
              <View key={w.key} style={styles.spendRow}>
                <Text style={styles.spendLabel}>{weekLabel(w.key)}</Text>
                <Text style={styles.spendValue}>{money(w.total)}</Text>
              </View>
            ))}
          </Card>

          {flags.length > 0 ? (
            <Card title="⚠ Unusually high bills">
              {flags.map((f) => (
                <View key={f.billId} style={styles.spendRow}>
                  <Text style={styles.spendLabel} numberOfLines={1}>{f.storeName}</Text>
                  <Text style={[styles.spendValue, styles.up]}>
                    {money(f.total)} (avg {money(f.average)})
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}

          <Card title="Top 5 costs">
            {costs.length ? costs.map((c) => itemRow(c, money(c.total))) : <Text style={styles.itemSub}>No priced items yet.</Text>}
          </Card>

          <Card title="Top 5 repeated items">
            {repeated.map((r) => itemRow(r, `×${r.count}`))}
          </Card>
        </ScrollView>
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  empty: { ...typography.body1, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xxl, paddingHorizontal: spacing.lg },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md, ...shadows.xs },
  cardTitle: { ...typography.overline, color: colors.textMuted, marginBottom: spacing.sm },
  spendRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.xs },
  spendLabel: { ...typography.body2, color: colors.textSecondary, flex: 1 },
  spendValue: { ...typography.subtitle1, color: colors.text, fontWeight: '700' },
  itemRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.xs, gap: spacing.sm },
  itemName: { ...typography.subtitle2, color: colors.text, flex: 1 },
  itemRight: { alignItems: 'flex-end' },
  itemValue: { ...typography.subtitle2, color: colors.text, fontWeight: '700' },
  itemSub: { ...typography.caption, color: colors.textSecondary, marginTop: 1 },
  up: { color: colors.error },
  down: { color: '#16A34A' },
});
