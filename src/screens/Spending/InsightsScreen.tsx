import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useAppSelector } from '../../store/hooks';
import { selectBills } from '../../store/slices/billSlice';
import {
  spendByMonth,
  spendByWeek,
  topCosts,
  topRepeated,
  priceHistory,
  flagHighBills,
  weekKey,
  monthKey,
  type PricePoint,
  type TopItem,
} from '../../utils/spendingInsights';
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
const dayLabel = (iso: string) => {
  try {
    return format(parseISO(iso), 'd MMM yyyy');
  } catch {
    return iso;
  }
};
const arrow = (c: PricePoint['change']) => (c === 'up' ? '▲' : c === 'down' ? '▼' : '');
const changeStyle = (c: PricePoint['change']) => (c === 'up' ? styles.up : c === 'down' ? styles.down : undefined);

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

  const months = useMemo(() => spendByMonth(bills), [bills]);
  const weeks = useMemo(() => spendByWeek(bills), [bills]);
  const costs = useMemo(() => topCosts(bills, 5), [bills]);
  const repeated = useMemo(() => topRepeated(bills, 5), [bills]);
  const flags = useMemo(() => flagHighBills(bills), [bills]);
  const histories = useMemo(() => {
    const map: Record<string, PricePoint[]> = {};
    for (const it of [...costs, ...repeated]) {
      if (!map[it.normalizedName]) map[it.normalizedName] = priceHistory(bills, it.normalizedName);
    }
    return map;
  }, [bills, costs, repeated]);

  const overall = useMemo(() => bills.reduce((s, b) => s + b.total, 0), [bills]);
  const todayIso = new Date().toISOString().slice(0, 10);
  const thisMonth = months.find((m) => m.key === monthKey(todayIso))?.total ?? 0;
  const thisWeek = weeks.find((w) => w.key === weekKey(todayIso))?.total ?? 0;

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggle = (k: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(k) ? next.delete(k) : next.add(k);
      return next;
    });

  if (bills.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>No bills yet — scan a paid receipt to see insights.</Text>
      </View>
    );
  }

  const expandableItem = (it: TopItem, right: string) => {
    const hist = histories[it.normalizedName] ?? [];
    const open = expanded.has(it.normalizedName);
    const latest = hist[0];
    return (
      <View key={it.normalizedName}>
        <Pressable style={styles.itemRow} onPress={() => toggle(it.normalizedName)}>
          <Text style={styles.caret}>{open ? '▾' : '▸'}</Text>
          <Text style={styles.itemName} numberOfLines={1}>{it.name}</Text>
          <View style={styles.itemRight}>
            <Text style={styles.itemValue}>{right}</Text>
            {latest ? (
              <Text style={[styles.itemSub, changeStyle(latest.change)]}>
                {money(latest.price)} {arrow(latest.change)}
              </Text>
            ) : null}
          </View>
        </Pressable>
        {open ? (
          <View style={styles.history}>
            {hist.length ? (
              hist.map((h, i) => (
                <View key={i} style={styles.histRow}>
                  <Text style={styles.histLeft}>{dayLabel(h.date)} · {h.store || '—'}</Text>
                  <Text style={[styles.histPrice, changeStyle(h.change)]}>
                    {money(h.price)} {arrow(h.change)}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.histEmpty}>No price history.</Text>
            )}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={760}>
        <ScrollView contentContainerStyle={styles.content}>
          {/* Summary tiles */}
          <View style={styles.tiles}>
            <View style={styles.tile}>
              <Text style={styles.tileLabel}>This week</Text>
              <Text style={styles.tileValue}>{money(thisWeek)}</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileLabel}>This month</Text>
              <Text style={styles.tileValue}>{money(thisMonth)}</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileLabel}>Overall</Text>
              <Text style={styles.tileValue}>{money(overall)}</Text>
            </View>
          </View>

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

          <Card title="Top 5 costs · tap to see purchases">
            {costs.length ? costs.map((c) => expandableItem(c, money(c.total))) : <Text style={styles.histEmpty}>No priced items yet.</Text>}
          </Card>

          <Card title="Top 5 repeated items · tap to see purchases">
            {repeated.map((r) => expandableItem(r, `×${r.count}`))}
          </Card>

          <Card title="Spend by month">
            {months.slice(0, 6).map((m) => (
              <View key={m.key} style={styles.spendRow}>
                <Text style={styles.spendLabel}>{monthLabel(m.key)}</Text>
                <Text style={styles.spendValue}>{money(m.total)}</Text>
              </View>
            ))}
          </Card>

          <Card title="Spend by week">
            {weeks.slice(0, 6).map((w) => (
              <View key={w.key} style={styles.spendRow}>
                <Text style={styles.spendLabel}>{weekLabel(w.key)}</Text>
                <Text style={styles.spendValue}>{money(w.total)}</Text>
              </View>
            ))}
          </Card>
        </ScrollView>
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  empty: { ...typography.body1, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xxl, paddingHorizontal: spacing.lg },
  tiles: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  tile: { flex: 1, backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: 'center', ...shadows.xs },
  tileLabel: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.xs },
  tileValue: { ...typography.subtitle1, color: colors.text, fontWeight: '700' },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md, ...shadows.xs },
  cardTitle: { ...typography.overline, color: colors.textMuted, marginBottom: spacing.sm },
  spendRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.xs },
  spendLabel: { ...typography.body2, color: colors.textSecondary, flex: 1 },
  spendValue: { ...typography.subtitle1, color: colors.text, fontWeight: '700' },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, gap: spacing.xs },
  caret: { ...typography.caption, color: colors.textMuted, width: 14 },
  itemName: { ...typography.subtitle2, color: colors.text, flex: 1 },
  itemRight: { alignItems: 'flex-end' },
  itemValue: { ...typography.subtitle2, color: colors.text, fontWeight: '700' },
  itemSub: { ...typography.caption, color: colors.textSecondary, marginTop: 1 },
  history: { paddingLeft: spacing.lg, paddingBottom: spacing.sm, borderLeftWidth: 2, borderLeftColor: colors.divider, marginLeft: spacing.xs },
  histRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  histLeft: { ...typography.caption, color: colors.textSecondary, flex: 1 },
  histPrice: { ...typography.caption, color: colors.text, fontWeight: '600' },
  histEmpty: { ...typography.caption, color: colors.textMuted },
  up: { color: colors.error },
  down: { color: '#16A34A' },
});
