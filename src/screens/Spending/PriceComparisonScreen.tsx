import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '../../store/hooks';
import { selectBills } from '../../store/slices/billSlice';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import {
  availableSelections,
  buildComparison,
  type ComparisonFilters,
  type UnitDimension,
} from '../../utils/priceComparison';
import { PRODUCT_TIERS } from '../../utils/productTier';
import type { ProductTier } from '../../types/bill';
import { translateItemName } from '../../utils/billDictionary';
import type { Language } from '../../i18n';
import { format, parseISO } from 'date-fns';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

const shortDay = (iso: string) => {
  try {
    return format(parseISO(iso), 'd MMM');
  } catch {
    return iso;
  }
};

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export default function PriceComparisonScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Language;
  const bills = useAppSelector(selectBills);
  const translateItems = useAppSelector((s) => s.settings.translateBillItems);

  const selections = useMemo(() => availableSelections(bills), [bills]);

  // Distinct items (by normalised key), keeping the first option as representative.
  const items = useMemo(() => {
    const seen = new Map<string, { item: string; displayName: string; label: string | null }>();
    for (const o of selections) {
      if (!seen.has(o.item)) seen.set(o.item, { item: o.item, displayName: o.displayName, label: o.label });
    }
    return [...seen.values()];
  }, [selections]);

  const [selItem, setSelItem] = useState<string | null>(null);
  const [selTier, setSelTier] = useState<ProductTier>('standard');
  const [selPeriod, setSelPeriod] = useState<string | null>(null); // "year-Qn"

  const currentItem = selItem ?? items[0]?.item ?? null;

  // Periods available for the current item + tier.
  const periods = useMemo(() => {
    if (!currentItem) return [] as { key: string; year: number; quarter: 1 | 2 | 3 | 4 }[];
    const map = new Map<string, { key: string; year: number; quarter: 1 | 2 | 3 | 4 }>();
    for (const o of selections) {
      if (o.item !== currentItem || o.tier !== selTier) continue;
      const key = `${o.year}-Q${o.quarter}`;
      if (!map.has(key)) map.set(key, { key, year: o.year, quarter: o.quarter });
    }
    return [...map.values()];
  }, [selections, currentItem, selTier]);

  const currentPeriod = useMemo(() => periods.find((p) => p.key === selPeriod) ?? periods[0] ?? null, [periods, selPeriod]);

  // The category for the current item is deterministic; take it from any option.
  const category = useMemo(
    () => selections.find((o) => o.item === currentItem)?.category ?? null,
    [selections, currentItem],
  );

  const group = useMemo(() => {
    if (!currentItem || !category || !currentPeriod) return null;
    const filters: ComparisonFilters = {
      item: currentItem,
      category,
      tier: selTier,
      year: currentPeriod.year,
      quarter: currentPeriod.quarter,
    };
    return buildComparison(bills, filters);
  }, [bills, currentItem, category, selTier, currentPeriod]);

  const itemLabel = (it: { item: string; displayName: string; label: string | null }) => {
    if (it.label) return t(it.label);
    if (translateItems) {
      const tr = translateItemName(it.displayName, lang);
      if (tr) return tr.text;
    }
    return it.displayName;
  };

  const perUnitLabel = (dim: UnitDimension | null): string => {
    switch (dim) {
      case 'kg':
        return t('priceComparison.perKg');
      case 'L':
        return t('priceComparison.perL');
      case 'pcs':
        return t('priceComparison.perPcs');
      case 'pack':
        return t('priceComparison.perPack');
      default:
        return '';
    }
  };

  const money = (n: number, ccy: string) => `${ccy} ${n.toFixed(2)}`;
  const perUnitMoney = (n: number, ccy: string, dim: UnitDimension | null) =>
    `${ccy} ${n.toFixed(2)} ${perUnitLabel(dim)}`.trim();

  if (bills.length === 0) {
    return (
      <ResponsiveContainer style={styles.container}>
        <View style={styles.emptyWrap}>
          <Text style={styles.empty}>{t('priceComparison.noBills')}</Text>
        </View>
      </ResponsiveContainer>
    );
  }

  if (items.length === 0) {
    return (
      <ResponsiveContainer style={styles.container}>
        <View style={styles.emptyWrap}>
          <Text style={styles.empty}>{t('priceComparison.noComparable')}</Text>
        </View>
      </ResponsiveContainer>
    );
  }

  const ccy = group?.rows[0]?.currency ?? 'CHF';

  return (
    <ResponsiveContainer style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>{t('priceComparison.subtitle')}</Text>

        {/* Item picker */}
        <Text style={styles.filterLabel}>{t('priceComparison.item')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {items.map((it) => (
            <Chip
              key={it.item}
              label={itemLabel(it)}
              active={it.item === currentItem}
              onPress={() => {
                setSelItem(it.item);
                setSelPeriod(null);
              }}
            />
          ))}
        </ScrollView>

        {/* Tier picker (default Standard) */}
        <Text style={styles.filterLabel}>{t('priceComparison.tier')}</Text>
        <View style={styles.chipRow}>
          {PRODUCT_TIERS.map((tier) => (
            <Chip
              key={tier}
              label={t(`productTier.${tier}`)}
              active={tier === selTier}
              onPress={() => {
                setSelTier(tier);
                setSelPeriod(null);
              }}
            />
          ))}
        </View>

        {/* Quarter picker */}
        {periods.length > 0 ? (
          <>
            <Text style={styles.filterLabel}>{t('priceComparison.period')}</Text>
            <View style={styles.chipRow}>
              {periods.map((p) => (
                <Chip
                  key={p.key}
                  label={t('priceComparison.quarterLabel', { quarter: p.quarter, year: p.year })}
                  active={p.key === (currentPeriod?.key ?? '')}
                  onPress={() => setSelPeriod(p.key)}
                />
              ))}
            </View>
          </>
        ) : null}

        {/* Results */}
        {!group || group.rows.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.empty}>{t('priceComparison.noComparable')}</Text>
          </View>
        ) : (
          <>
            <View style={styles.tableHeader}>
              <Text style={[styles.th, styles.colStore]}>{t('priceComparison.store')}</Text>
              <Text style={[styles.th, styles.colDate]}>{t('priceComparison.date')}</Text>
              <Text style={[styles.th, styles.colPerUnit]}>{perUnitLabel(group.unitDimension)}</Text>
            </View>
            {group.rows.map((r, i) => {
              const isLowest = group.lowest != null && r === group.lowest;
              return (
                <View key={`${r.store}-${r.date}-${i}`} style={[styles.row, isLowest && styles.rowLowest]}>
                  <View style={styles.colStore}>
                    <Text style={styles.store}>
                      {r.store}
                      {isLowest ? ' ✅' : ''}
                    </Text>
                    <Text style={styles.sub}>
                      {r.quantity}
                      {r.unit !== 'pcs' ? ` ${r.unit}` : ' pcs'} · {money(r.price, r.currency)}
                    </Text>
                  </View>
                  <Text style={[styles.cell, styles.colDate]}>{shortDay(r.date)}</Text>
                  <Text style={[styles.cell, styles.colPerUnit, isLowest && styles.lowestText]}>
                    {money(r.pricePerUnit, r.currency)}
                  </Text>
                </View>
              );
            })}

            {group.excludedCount > 0 ? (
              <Text style={styles.note}>{t('priceComparison.excludedNote', { count: group.excludedCount })}</Text>
            ) : null}

            {/* Summary */}
            {group.sufficient && group.lowest && group.highest ? (
              <View style={styles.summary}>
                <Text style={styles.summaryHead}>{t('priceComparison.lowestRecorded')}</Text>
                <Text style={styles.summaryLow}>
                  {t('priceComparison.summaryLine', {
                    store: group.lowest.store,
                    price: perUnitMoney(group.lowest.pricePerUnit, group.lowest.currency, group.unitDimension),
                    date: shortDay(group.lowest.date),
                  })}
                </Text>
                <Text style={[styles.summaryHead, { marginTop: spacing.sm }]}>{t('priceComparison.highestRecorded')}</Text>
                <Text style={styles.summaryHigh}>
                  {t('priceComparison.summaryLine', {
                    store: group.highest.store,
                    price: perUnitMoney(group.highest.pricePerUnit, group.highest.currency, group.unitDimension),
                    date: shortDay(group.highest.date),
                  })}
                </Text>
              </View>
            ) : (
              <Text style={styles.note}>{t('priceComparison.insufficient')}</Text>
            )}
          </>
        )}
      </ScrollView>
    </ResponsiveContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  subtitle: { ...typography.body2, color: colors.textSecondary, marginBottom: spacing.md },
  filterLabel: { ...typography.caption, color: colors.textMuted, textTransform: 'uppercase', marginTop: spacing.md, marginBottom: spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, paddingRight: spacing.lg },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.surfaceVariant },
  chipText: { ...typography.body2, color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  tableHeader: { flexDirection: 'row', marginTop: spacing.lg, paddingBottom: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.divider },
  th: { ...typography.caption, color: colors.textMuted, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowLowest: { backgroundColor: colors.successSoft, borderRadius: borderRadius.sm },
  colStore: { flex: 1, paddingHorizontal: spacing.xs },
  colDate: { width: 64 },
  colPerUnit: { width: 110, textAlign: 'right' },
  store: { ...typography.subtitle2, color: colors.text },
  sub: { ...typography.caption, color: colors.textSecondary, marginTop: 1 },
  cell: { ...typography.body2, color: colors.text },
  lowestText: { color: colors.success, fontWeight: '700' },
  note: { ...typography.caption, color: colors.textMuted, marginTop: spacing.sm },
  summary: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryHead: { ...typography.caption, color: colors.textMuted, textTransform: 'uppercase' },
  summaryLow: { ...typography.subtitle1, color: colors.success, marginTop: 2 },
  summaryHigh: { ...typography.subtitle1, color: colors.text, marginTop: 2 },
  emptyWrap: { padding: spacing.xl, alignItems: 'center' },
  empty: { ...typography.body1, color: colors.textSecondary, textAlign: 'center' },
});
