import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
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
  type PricePoint,
  type TopItem,
} from '../../utils/spendingInsights';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { categorizeSpend, categorizeFoodItems, FOOD_GROUPS, type FoodGroup } from '../../utils/itemCategory';
import { translateItemName } from '../../utils/billDictionary';
import type { Language } from '../../i18n';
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
const shortDay = (iso: string) => {
  try {
    return format(parseISO(iso), 'd MMM');
  } catch {
    return iso;
  }
};
function isoDaysAgo(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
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
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<Nav>();
  const bills = useAppSelector(selectBills);
  const translateItems = useAppSelector((s) => s.settings.translateBillItems);
  const lang = i18n.language as Language;
  const [scope, setScope] = useState<'last7' | 'last30' | 'overall'>('last30');
  const [viewMode, setViewMode] = useState<'buying' | 'categories'>('buying');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const todayIso = new Date().toISOString().slice(0, 10);
  const cutoff7 = isoDaysAgo(todayIso, 7);
  const cutoff30 = isoDaysAgo(todayIso, 30);

  const months = useMemo(() => spendByMonth(bills), [bills]);
  const weeks = useMemo(() => spendByWeek(bills), [bills]);
  const flags = useMemo(() => flagHighBills(bills), [bills]);
  const overall = useMemo(() => bills.reduce((s, b) => s + b.total, 0), [bills]);
  const last7 = useMemo(() => bills.filter((b) => b.purchasedAt >= cutoff7).reduce((s, b) => s + b.total, 0), [bills, cutoff7]);
  const last30 = useMemo(() => bills.filter((b) => b.purchasedAt >= cutoff30).reduce((s, b) => s + b.total, 0), [bills, cutoff30]);
  const newest = bills[0]?.purchasedAt ?? todayIso;
  const oldest = bills[bills.length - 1]?.purchasedAt ?? todayIso;
  const rangeLabel = (from: string, to: string) => `${shortDay(from)} – ${shortDay(to)}`;

  const scopedBills = useMemo(() => {
    if (scope === 'last7') return bills.filter((b) => b.purchasedAt >= cutoff7);
    if (scope === 'last30') return bills.filter((b) => b.purchasedAt >= cutoff30);
    return bills;
  }, [bills, scope, cutoff7, cutoff30]);

  const categorySpend = useMemo(() => categorizeSpend(scopedBills), [scopedBills]);
  const foodItems = useMemo(() => categorizeFoodItems(scopedBills), [scopedBills]);
  const costs = useMemo(() => topCosts(scopedBills, 5), [scopedBills]);
  const repeated = useMemo(() => topRepeated(scopedBills, 5), [scopedBills]);
  const histories = useMemo(() => {
    const map: Record<string, PricePoint[]> = {};
    for (const it of [...costs, ...repeated]) {
      if (!map[it.normalizedName]) map[it.normalizedName] = priceHistory(bills, it.normalizedName);
    }
    return map;
  }, [bills, costs, repeated]);

  const scopeLabel =
    scope === 'last7' ? t('insights.scopeLast7') : scope === 'last30' ? t('insights.scopeLast30') : t('insights.scopeOverall');
  const toggle = (k: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(k) ? next.delete(k) : next.add(k);
      return next;
    });

  if (bills.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>{t('insights.empty')}</Text>
      </View>
    );
  }

  // A labelled spend row with a proportion bar (used by the Categories view).
  const catRow = (key: string, label: string, amount: number, base: number) => {
    const pct = base > 0 ? Math.round((amount / base) * 100) : 0;
    return (
      <View key={key} style={styles.catLine}>
        <View style={styles.catLineHead}>
          <Text style={styles.spendLabel} numberOfLines={1}>{label}</Text>
          <Text style={styles.spendValueSm}>{money(amount)} · {pct}%</Text>
        </View>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${pct}%` }]} />
        </View>
      </View>
    );
  };

  // Expandable food group: shows its items × times purchased when open.
  const foodGroupRow = (g: FoodGroup) => {
    const key = `cat:${g}`;
    const open = expanded.has(key);
    const amount = categorySpend.foodGroups[g];
    const pct = categorySpend.food > 0 ? Math.round((amount / categorySpend.food) * 100) : 0;
    const items = foodItems[g];
    return (
      <View key={g}>
        <Pressable style={styles.catLine} onPress={() => toggle(key)} accessibilityRole="button">
          <View style={styles.catLineHead}>
            <Text style={styles.spendLabel} numberOfLines={1}>{open ? '▾ ' : '▸ '}{t(`insights.group_${g}`)}</Text>
            <Text style={styles.spendValueSm}>{money(amount)} · {pct}%</Text>
          </View>
          <View style={styles.barTrack}><View style={[styles.barFill, { width: `${pct}%` }]} /></View>
        </Pressable>
        {open ? (
          <View style={styles.history}>
            {items.length ? (
              items.map((it) => {
                // Commodity rows are already in the user's language via labelKey.
                // Per-item rows keep the original name; add a translation beneath
                // it (same dictionary + setting as the Buying view).
                const label = it.labelKey ? t(it.labelKey) : it.name;
                const tr = it.labelKey || !translateItems ? null : translateItemName(it.name, lang);
                return (
                  <View key={it.normalizedName} style={styles.histRow}>
                    <View style={styles.histLeftCol}>
                      <Text style={styles.histLeft} numberOfLines={1}>{label} · ×{it.count}</Text>
                      {tr ? <Text style={styles.histTranslation} numberOfLines={1}>{tr.text}</Text> : null}
                    </View>
                    <Text style={styles.histPrice}>{money(it.total)}</Text>
                  </View>
                );
              })
            ) : (
              <Text style={styles.histEmpty}>{t('insights.noItemsYet')}</Text>
            )}
          </View>
        ) : null}
      </View>
    );
  };

  const categoriesView = (
    <>
      <Card title={t('insights.foodVsNonFood')}>
        {categorySpend.total === 0 ? (
          <Text style={styles.histEmpty}>{t('insights.noItemsScope', { scope: scopeLabel })}</Text>
        ) : (
          <>
            {catRow('food', t('insights.food'), categorySpend.food, categorySpend.total)}
            {catRow('nonFood', t('insights.nonFood'), categorySpend.nonFood, categorySpend.total)}
            {categorySpend.unknown > 0
              ? catRow('unknown', t('insights.uncategorized'), categorySpend.unknown, categorySpend.total)
              : null}
          </>
        )}
      </Card>
      {categorySpend.food > 0 ? (
        <Card title={t('insights.foodBreakdown')}>
          {FOOD_GROUPS.filter((g) => categorySpend.foodGroups[g] > 0).map((g) => foodGroupRow(g))}
        </Card>
      ) : null}
    </>
  );

  const expandableItem = (it: TopItem) => {
    const hist = histories[it.normalizedName] ?? [];
    const open = expanded.has(it.normalizedName);
    const avg = it.count > 0 ? it.total / it.count : 0;
    const sub = it.total > 0 ? t('insights.unitsAvg', { count: it.count, amount: money(avg) }) : t('insights.units', { count: it.count });
    const translation = translateItems ? translateItemName(it.name, lang) : null;
    return (
      <View key={it.normalizedName}>
        <Pressable style={styles.itemRow} onPress={() => toggle(it.normalizedName)}>
          <Text style={styles.caret}>{open ? '▾' : '▸'}</Text>
          <View style={styles.itemMain}>
            <Text style={styles.itemName} numberOfLines={1}>{it.name}</Text>
            {translation ? <Text style={styles.itemTranslation} numberOfLines={1}>{translation.text}</Text> : null}
            <Text style={styles.itemSub}>{sub}</Text>
          </View>
          <Text style={styles.itemValue}>{money(it.total)}</Text>
        </Pressable>
        {open ? (
          <View style={styles.history}>
            {hist.length ? (
              hist.map((h, i) => (
                <View key={i} style={styles.histRow}>
                  <Text style={styles.histLeft}>
                    {dayLabel(h.date)} · {h.store || '—'}{h.quantity ? ` · ${h.quantity}×` : ''}
                  </Text>
                  <Text style={[styles.histPrice, changeStyle(h.change)]}>
                    {money(h.price)} {arrow(h.change)}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.histEmpty}>{t('insights.noPriceHistory')}</Text>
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
            <Text style={styles.title}>{t('spending.insights')}</Text>
            <Text style={styles.subtitle}>
              {t('insights.bills', { count: bills.length })} · {money(overall)} {t('insights.total')}
            </Text>
          </View>

          {/* Cross-store fair price comparison */}
          <Pressable
            style={styles.compareCta}
            onPress={() => navigation.navigate('PriceComparison')}
            accessibilityRole="button"
            accessibilityLabel={t('priceComparison.entryTitle')}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.compareCtaTitle}>{t('priceComparison.entryTitle')}</Text>
              <Text style={styles.compareCtaHint}>{t('priceComparison.entryHint')}</Text>
            </View>
            <Text style={styles.compareCtaArrow}>›</Text>
          </Pressable>

          {/* Buying (how/when) vs Categories (what) */}
          <View style={styles.modeRow}>
            {(['buying', 'categories'] as const).map((m) => {
              const active = viewMode === m;
              return (
                <Pressable
                  key={m}
                  style={[styles.modeBtn, active && styles.modeBtnActive]}
                  onPress={() => setViewMode(m)}
                  accessibilityRole="button"
                  accessibilityState={active ? { selected: true } : {}}
                >
                  <Text style={[styles.modeText, active && styles.modeTextActive]}>{t(`insights.mode_${m}`)}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Summary tiles — tap to scope the breakdown */}
          <View style={styles.tiles}>
            {([
              { key: 'last7', labelKey: 'insights.last7', value: last7, range: rangeLabel(cutoff7, todayIso) },
              { key: 'last30', labelKey: 'insights.last30', value: last30, range: rangeLabel(cutoff30, todayIso) },
              { key: 'overall', labelKey: 'insights.overall', value: overall, range: rangeLabel(oldest, newest) },
            ] as const).map((tile) => {
              const active = scope === tile.key;
              return (
                <Pressable
                  key={tile.key}
                  style={[styles.tile, active && styles.tileActive]}
                  onPress={() => setScope(tile.key)}
                  accessibilityRole="button"
                  accessibilityState={active ? { selected: true } : {}}
                >
                  <Text style={[styles.tileLabel, active && styles.tileTextActive]}>{t(tile.labelKey)}</Text>
                  <Text style={[styles.tileValue, active && styles.tileTextActive]}>{money(tile.value)}</Text>
                  <Text style={[styles.tileRange, active && styles.tileTextActive]} numberOfLines={1}>{tile.range}</Text>
                </Pressable>
              );
            })}
          </View>

          {viewMode === 'categories' ? (
            categoriesView
          ) : scope === 'overall' ? (
            <>
              {/* Trends first */}
              <View style={styles.trendRow}>
                <View style={styles.trendCol}>
                  <Card title={t('insights.byMonth')}>
                    {months.slice(0, 4).map((m) => (
                      <View key={m.key} style={styles.spendRow}>
                        <Text style={styles.spendLabelSm} numberOfLines={1}>{monthLabel(m.key)}</Text>
                        <Text style={styles.spendValueSm}>{money(m.total)}</Text>
                      </View>
                    ))}
                  </Card>
                </View>
                <View style={styles.trendCol}>
                  <Card title={t('insights.byWeek')}>
                    {weeks.slice(0, 4).map((w) => (
                      <View key={w.key} style={styles.spendRow}>
                        <Text style={styles.spendLabelSm} numberOfLines={1}>{weekLabel(w.key)}</Text>
                        <Text style={styles.spendValueSm}>{money(w.total)}</Text>
                      </View>
                    ))}
                  </Card>
                </View>
              </View>

              {/* High bills — each links to its bill */}
              {flags.length > 0 ? (
                <Card title={t('insights.highBills')} alert>
                  {flags.map((f) => (
                    <Pressable
                      key={f.billId}
                      style={styles.spendRow}
                      onPress={() => navigation.navigate('BillDetail', { billId: f.billId })}
                      accessibilityRole="button"
                      accessibilityLabel={f.storeName}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.spendLabel} numberOfLines={1}>{f.storeName}</Text>
                        <Text style={styles.itemSub}>{dayLabel(f.date)} · {t('insights.usual', { amount: money(f.average) })}</Text>
                      </View>
                      <Text style={[styles.spendValue, styles.up]}>{money(f.total)} ›</Text>
                    </Pressable>
                  ))}
                </Card>
              ) : null}

              {/* Top costs | Most bought — two columns */}
              <View style={styles.trendRow}>
                <View style={styles.trendCol}>
                  <Card title={t('insights.topCosts')}>
                    {costs.length ? costs.map((c) => expandableItem(c)) : <Text style={styles.histEmpty}>{t('insights.noSpendYet')}</Text>}
                  </Card>
                </View>
                <View style={styles.trendCol}>
                  <Card title={t('insights.mostBought')}>
                    {repeated.length ? repeated.map((r) => expandableItem(r)) : <Text style={styles.histEmpty}>{t('insights.noItemsYet')}</Text>}
                  </Card>
                </View>
              </View>
            </>
          ) : (
            <>
              <Card title={t('insights.topCostsScope', { scope: scopeLabel })}>
                {costs.length ? costs.map((c) => expandableItem(c)) : <Text style={styles.histEmpty}>{t('insights.noSpendScope', { scope: scopeLabel })}</Text>}
              </Card>
              <Card title={t('insights.mostBoughtScope', { scope: scopeLabel })}>
                {repeated.length ? repeated.map((r) => expandableItem(r)) : <Text style={styles.histEmpty}>{t('insights.noItemsScope', { scope: scopeLabel })}</Text>}
              </Card>
            </>
          )}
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
  compareCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  compareCtaTitle: { ...typography.subtitle1, color: colors.text },
  compareCtaHint: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  compareCtaArrow: { ...typography.h2, color: colors.textMuted },
  modeRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.md },
  modeBtn: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: borderRadius.md, backgroundColor: colors.surfaceVariant },
  modeBtnActive: { backgroundColor: colors.primary },
  modeText: { ...typography.subtitle2, color: colors.textSecondary },
  modeTextActive: { color: colors.textOnPrimary },
  catLine: { marginBottom: spacing.sm },
  catLineHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  barTrack: { height: 10, borderRadius: 5, backgroundColor: colors.surfaceVariant, overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5, backgroundColor: colors.primary },
  tiles: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  tile: { flex: 1, backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: 'center', ...shadows.xs },
  tileActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tileLabel: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.xs },
  tileValue: { ...typography.subtitle1, color: colors.text, fontWeight: '700' },
  tileRange: { ...typography.caption, color: colors.textMuted, marginTop: 2, fontSize: 10 },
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
  itemTranslation: { ...typography.caption, color: colors.textMuted, fontStyle: 'italic', fontSize: 11 },
  itemValue: { ...typography.caption, color: colors.text, fontWeight: '700' },
  itemSub: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
  history: { paddingLeft: spacing.lg, paddingBottom: spacing.sm, borderLeftWidth: 2, borderLeftColor: colors.divider, marginLeft: spacing.xs },
  histRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  histLeft: { ...typography.caption, color: colors.textSecondary },
  histLeftCol: { flex: 1 },
  histTranslation: { ...typography.caption, color: colors.textMuted, fontStyle: 'italic', fontSize: 11 },
  histPrice: { ...typography.caption, color: colors.text, fontWeight: '600' },
  histEmpty: { ...typography.caption, color: colors.textMuted },
  up: { color: colors.error },
  down: { color: '#16A34A' },
});
