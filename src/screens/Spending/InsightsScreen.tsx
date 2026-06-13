import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { SpendingStackParamList } from '../../navigation/types';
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

type Nav = NativeStackNavigationProp<SpendingStackParamList, 'Insights'>;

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

function Card({ title, children, alert }: { title: string; children: React.ReactNode; alert?: boolean }) {
  return (
    <View style={[styles.card, alert && styles.cardAlert]}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function InsightsScreen() {
  const navigation = useNavigation<Nav>();
  const bills = useAppSelector(selectBills);
  const [scope, setScope] = useState<'week' | 'month' | 'overall'>('month');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const todayIso = new Date().toISOString().slice(0, 10);
  const wk = weekKey(todayIso);
  const mo = monthKey(todayIso);

  const months = useMemo(() => spendByMonth(bills), [bills]);
  const weeks = useMemo(() => spendByWeek(bills), [bills]);
  const flags = useMemo(() => flagHighBills(bills), [bills]);
  const overall = useMemo(() => bills.reduce((s, b) => s + b.total, 0), [bills]);
  const thisMonth = months.find((m) => m.key === mo)?.total ?? 0;
  const thisWeek = weeks.find((w) => w.key === wk)?.total ?? 0;

  const scopedBills = useMemo(() => {
    if (scope === 'week') return bills.filter((b) => weekKey(b.purchasedAt) === wk);
    if (scope === 'month') return bills.filter((b) => monthKey(b.purchasedAt) === mo);
    return bills;
  }, [bills, scope, wk, mo]);

  const costs = useMemo(() => topCosts(scopedBills, 5), [scopedBills]);
  const repeated = useMemo(() => topRepeated(scopedBills, 5), [scopedBills]);
  const histories = useMemo(() => {
    const map: Record<string, PricePoint[]> = {};
    for (const it of [...costs, ...repeated]) {
      if (!map[it.normalizedName]) map[it.normalizedName] = priceHistory(bills, it.normalizedName);
    }
    return map;
  }, [bills, costs, repeated]);

  const scopeLabel = scope === 'week' ? 'this week' : scope === 'month' ? 'this month' : 'overall';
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

  const expandableItem = (it: TopItem) => {
    const hist = histories[it.normalizedName] ?? [];
    const open = expanded.has(it.normalizedName);
    const avg = it.count > 0 ? it.total / it.count : 0;
    const sub = it.total > 0 ? `${it.count}× · avg ${money(avg)}` : `${it.count}×`;
    return (
      <View key={it.normalizedName}>
        <Pressable style={styles.itemRow} onPress={() => toggle(it.normalizedName)}>
          <Text style={styles.caret}>{open ? '▾' : '▸'}</Text>
          <View style={styles.itemMain}>
            <Text style={styles.itemName} numberOfLines={1}>{it.name}</Text>
            <Text style={styles.itemSub}>{sub}</Text>
          </View>
          <Text style={styles.itemValue}>{money(it.total)}</Text>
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
          {/* Heading */}
          <View style={styles.header}>
            <Text style={styles.title}>Insights</Text>
            <Text style={styles.subtitle}>
              {bills.length} {bills.length === 1 ? 'bill' : 'bills'} · {money(overall)} total
            </Text>
          </View>

          {/* Summary tiles — tap to scope the breakdown */}
          <View style={styles.tiles}>
            {([
              { key: 'week', label: 'This week', value: thisWeek },
              { key: 'month', label: 'This month', value: thisMonth },
              { key: 'overall', label: 'Overall', value: overall },
            ] as const).map((t) => {
              const active = scope === t.key;
              return (
                <Pressable
                  key={t.key}
                  style={[styles.tile, active && styles.tileActive]}
                  onPress={() => setScope(t.key)}
                  accessibilityRole="button"
                  accessibilityState={active ? { selected: true } : {}}
                >
                  <Text style={[styles.tileLabel, active && styles.tileTextActive]}>{t.label}</Text>
                  <Text style={[styles.tileValue, active && styles.tileTextActive]}>{money(t.value)}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Anomaly alert first (Overall) — each links to its bill */}
          {scope === 'overall' && flags.length > 0 ? (
            <Card title="⚠ Unusually high bills" alert>
              {flags.map((f) => (
                <Pressable
                  key={f.billId}
                  style={styles.spendRow}
                  onPress={() => navigation.navigate('BillDetail', { billId: f.billId })}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${f.storeName} bill`}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.spendLabel} numberOfLines={1}>{f.storeName}</Text>
                    <Text style={styles.itemSub}>{dayLabel(f.date)} · usual {money(f.average)}</Text>
                  </View>
                  <Text style={[styles.spendValue, styles.up]}>{money(f.total)} ›</Text>
                </Pressable>
              ))}
            </Card>
          ) : null}

          <Card title={`Top costs · ${scopeLabel}`}>
            {costs.length ? (
              costs.map((c) => expandableItem(c))
            ) : (
              <Text style={styles.histEmpty}>No spend recorded {scopeLabel}.</Text>
            )}
          </Card>

          <Card title={`Most bought · ${scopeLabel}`}>
            {repeated.length ? (
              repeated.map((r) => expandableItem(r))
            ) : (
              <Text style={styles.histEmpty}>No items recorded {scopeLabel}.</Text>
            )}
          </Card>

          {/* Trends over all time (Overall) */}
          {scope === 'overall' ? (
            <View style={styles.trendRow}>
              <View style={styles.trendCol}>
                <Card title="By month">
                  {months.slice(0, 4).map((m) => (
                    <View key={m.key} style={styles.spendRow}>
                      <Text style={styles.spendLabelSm} numberOfLines={1}>{monthLabel(m.key)}</Text>
                      <Text style={styles.spendValueSm}>{money(m.total)}</Text>
                    </View>
                  ))}
                </Card>
              </View>
              <View style={styles.trendCol}>
                <Card title="By week">
                  {weeks.slice(0, 4).map((w) => (
                    <View key={w.key} style={styles.spendRow}>
                      <Text style={styles.spendLabelSm} numberOfLines={1}>{weekLabel(w.key)}</Text>
                      <Text style={styles.spendValueSm}>{money(w.total)}</Text>
                    </View>
                  ))}
                </Card>
              </View>
            </View>
          ) : null}
        </ScrollView>
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  empty: { ...typography.body1, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xxl, paddingHorizontal: spacing.lg },
  header: { marginBottom: spacing.md },
  title: { ...typography.h1, color: colors.text },
  subtitle: { ...typography.body2, color: colors.textSecondary, marginTop: 2 },
  tiles: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  tile: { flex: 1, backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: 'center', ...shadows.xs },
  tileActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tileLabel: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.xs },
  tileValue: { ...typography.subtitle1, color: colors.text, fontWeight: '700' },
  tileTextActive: { color: colors.textOnPrimary },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md, ...shadows.xs },
  cardAlert: { borderColor: colors.error, backgroundColor: colors.errorSoft ?? colors.surface },
  cardTitle: { ...typography.overline, color: colors.textMuted, marginBottom: spacing.sm },
  trendRow: { flexDirection: 'row', gap: spacing.sm },
  trendCol: { flex: 1 },
  spendRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.xs },
  spendLabel: { ...typography.body2, color: colors.text, flex: 1 },
  spendValue: { ...typography.subtitle1, color: colors.text, fontWeight: '700' },
  spendLabelSm: { ...typography.caption, color: colors.textSecondary, flex: 1 },
  spendValueSm: { ...typography.caption, color: colors.text, fontWeight: '700' },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, gap: spacing.xs },
  caret: { ...typography.caption, color: colors.textMuted, width: 14 },
  itemMain: { flex: 1 },
  itemName: { ...typography.caption, color: colors.text, fontWeight: '600' },
  itemValue: { ...typography.caption, color: colors.text, fontWeight: '700' },
  itemSub: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
  history: { paddingLeft: spacing.lg, paddingBottom: spacing.sm, borderLeftWidth: 2, borderLeftColor: colors.divider, marginLeft: spacing.xs },
  histRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  histLeft: { ...typography.caption, color: colors.textSecondary, flex: 1 },
  histPrice: { ...typography.caption, color: colors.text, fontWeight: '600' },
  histEmpty: { ...typography.caption, color: colors.textMuted },
  up: { color: colors.error },
  down: { color: '#16A34A' },
});
