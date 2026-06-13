import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, SectionList, Pressable, Platform, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { SpendingStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId } from '../../store/slices/familySlice';
import { selectShops } from '../../store/slices/shopsSlice';
import { selectBills, addBill, deleteBill, deleteAllBills } from '../../store/slices/billSlice';
import { flagHighBills } from '../../utils/spendingInsights';
import { confirmDestructive } from '../../utils/confirm';
import { receiptOcrService } from '../../services/receiptOcrService';
import type { ExtractedReceipt } from '../../types/receipt';
import type { Bill } from '../../types/bill';
import type { AddBillInput } from '../../services/firebase/billService';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import BillReviewModal from './BillReviewModal';
import { format, parse, parseISO } from 'date-fns';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type Nav = NativeStackNavigationProp<SpendingStackParamList, 'SpendingMain'>;

function pickReceiptFiles(): Promise<File[]> {
  return new Promise((resolve) => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return resolve([]);
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,application/pdf';
    input.multiple = true;
    input.onchange = () => resolve(input.files ? Array.from(input.files) : []);
    input.click();
  });
}

const money = (n: number, ccy: string) => `${ccy} ${n.toFixed(2)}`;
const fmtDate = (iso: string) => {
  try {
    return format(parseISO(iso), 'd MMM yyyy');
  } catch {
    return iso;
  }
};
const monthLabel = (key: string) => {
  try {
    return format(parse(key, 'yyyy-MM', new Date()), 'MMMM yyyy');
  } catch {
    return key;
  }
};

type GroupBy = 'month' | 'store';

export default function BillsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((state) => state.auth.user?.uid);
  const bills = useAppSelector(selectBills);
  const shops = useAppSelector(selectShops);

  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<string | null>(null);
  const [scanQueue, setScanQueue] = useState<ExtractedReceipt[]>([]);
  const [scanError, setScanError] = useState<string | null>(null);
  const [groupBy, setGroupBy] = useState<GroupBy>('month');

  const sections = useMemo(() => {
    const groups = new Map<string, Bill[]>();
    for (const b of bills) {
      const key = groupBy === 'month' ? (b.purchasedAt || '').slice(0, 7) : b.storeName || 'Unknown store';
      const arr = groups.get(key) ?? [];
      arr.push(b);
      groups.set(key, arr);
    }
    const entries = [...groups.entries()].map(([key, data]) => ({
      key,
      title: groupBy === 'month' ? monthLabel(key) : key,
      total: data.reduce((s, b) => s + b.total, 0),
      data,
    }));
    // Month: most-recent first. Store: biggest spend first.
    entries.sort((a, b) => (groupBy === 'month' ? b.key.localeCompare(a.key) : b.total - a.total));
    return entries;
  }, [bills, groupBy]);

  const flaggedIds = useMemo(
    () => new Set(flagHighBills(bills).map((f) => f.billId)),
    [bills],
  );

  // today's date — used as the default in the review modal (computed at render)
  const todayIso = new Date().toISOString().slice(0, 10);

  if (!familyId || !currentUid) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>{t('common.loading')}</Text>
      </View>
    );
  }

  const handleScan = async () => {
    setScanError(null);
    const files = await pickReceiptFiles();
    if (!files.length) return;
    setScanning(true);
    const results: ExtractedReceipt[] = [];
    const failed: string[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        setScanProgress(files.length > 1 ? t('spending.readingN', { i: i + 1, total: files.length }) : t('spending.reading'));
        try {
          results.push(await receiptOcrService.recognize(files[i]));
        } catch (e) {
          // eslint-disable-next-line no-console
          console.error('[receipt scan] failed for', files[i].name, e);
          failed.push(files[i].name);
        }
      }
      setScanQueue(results);
      if (failed.length) setScanError(t('spending.couldNotReadFiles', { count: failed.length, files: failed.join(', ') }));
    } finally {
      setScanning(false);
      setScanProgress(null);
    }
  };

  // Save the current bill and advance to the next scanned one in the batch.
  const handleSave = (input: AddBillInput) => {
    dispatch(addBill({ familyId, byUid: currentUid, input }));
    setScanQueue((q) => q.slice(1));
  };

  const skipCurrent = () => setScanQueue((q) => q.slice(1));

  const confirmDeleteBill = (bill: Bill) =>
    confirmDestructive(
      t('spending.deleteBillTitle'),
      t('spending.deleteBillMsg', { store: bill.storeName || '—', amount: money(bill.total, bill.currency || 'CHF') }),
      () => dispatch(deleteBill({ familyId, billId: bill.id })),
    );

  const confirmClearAll = () =>
    confirmDestructive(
      t('spending.deleteAllTitle'),
      t('spending.deleteAllMsg', { count: bills.length }),
      () => dispatch(deleteAllBills({ familyId })),
    );

  const renderItem = ({ item }: { item: Bill }) => {
    const flagged = flaggedIds.has(item.id);
    return (
      <Pressable
        onPress={() => navigation.navigate('BillDetail', { billId: item.id })}
        accessibilityRole="button"
        style={({ hovered }: { hovered?: boolean }) => [styles.row, hovered && styles.rowHover]}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.store}>{item.storeName || '—'}</Text>
          <Text style={styles.meta}>
            {fmtDate(item.purchasedAt)} · {t('spending.items', { count: item.items.length })}
          </Text>
        </View>
        {flagged ? <Text style={styles.badge}>⚠ {t('spending.high')}</Text> : null}
        <Text style={styles.total}>{money(item.total, item.currency || 'CHF')}</Text>
        <Pressable
          onPress={() => confirmDeleteBill(item)}
          hitSlop={8}
          style={styles.del}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${item.storeName || 'bill'}`}
        >
          <Text style={styles.delText}>✕</Text>
        </Pressable>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={760}>
        <View style={styles.header}>
          <Pressable style={styles.headerBtn} onPress={() => navigation.navigate('Insights')}>
            <Text style={styles.headerBtnText}>📊 {t('spending.insights')}</Text>
          </Pressable>
          {bills.length > 0 ? (
            <Pressable style={styles.headerBtn} onPress={confirmClearAll} accessibilityLabel={t('spending.clearAll')}>
              <Text style={styles.headerBtnDanger}>🗑 {t('spending.clearAll')}</Text>
            </Pressable>
          ) : null}
          {Platform.OS === 'web' ? (
            <Pressable style={[styles.headerBtn, styles.headerBtnPrimary]} onPress={handleScan}>
              <Text style={styles.headerBtnPrimaryText}>🧾 {t('spending.scanBills')}</Text>
            </Pressable>
          ) : null}
        </View>

        {scanError ? (
          <Pressable style={styles.errorBanner} onPress={() => setScanError(null)}>
            <Text style={styles.errorText}>{scanError}</Text>
            <Text style={styles.errorHint}>{t('spending.couldNotReadHint')}</Text>
          </Pressable>
        ) : null}

        {bills.length > 0 ? (
          <View style={styles.toggleRow}>
            <Pressable
              style={[styles.togglePill, groupBy === 'month' && styles.togglePillActive]}
              onPress={() => setGroupBy('month')}
            >
              <Text style={[styles.toggleText, groupBy === 'month' && styles.toggleTextActive]}>{t('spending.byMonth')}</Text>
            </Pressable>
            <Pressable
              style={[styles.togglePill, groupBy === 'store' && styles.togglePillActive]}
              onPress={() => setGroupBy('store')}
            >
              <Text style={[styles.toggleText, groupBy === 'store' && styles.toggleTextActive]}>{t('spending.byStore')}</Text>
            </Pressable>
          </View>
        ) : null}

        <SectionList
          sections={sections}
          keyExtractor={(b) => b.id}
          renderItem={renderItem}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <Text style={styles.sectionTotal}>
                {money(section.total, 'CHF')} · {section.data.length}
              </Text>
            </View>
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🧾</Text>
              <Text style={styles.emptyText}>{t('spending.noBills')}</Text>
              <Text style={styles.emptyHint}>{t('spending.noBillsHint')}</Text>
            </View>
          }
        />
      </ResponsiveContainer>

      <BillReviewModal
        visible={scanQueue.length > 0}
        receipt={scanQueue[0] ?? null}
        shops={shops}
        todayIso={todayIso}
        batchRemaining={scanQueue.length}
        onClose={skipCurrent}
        onSave={handleSave}
      />

      {scanning ? (
        <View style={styles.scanOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.scanOverlayText}>{scanProgress ?? t('spending.reading')} {t('spending.onDevice')}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  headerBtn: { paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  headerBtnText: { ...typography.subtitle2, color: colors.text },
  headerBtnDanger: { ...typography.subtitle2, color: colors.error },
  del: { padding: spacing.sm, marginLeft: spacing.xs },
  delText: { ...typography.subtitle2, color: colors.textMuted },
  headerBtnPrimary: { backgroundColor: colors.primary, borderColor: colors.primary, marginLeft: 'auto' },
  headerBtnPrimaryText: { ...typography.subtitle2, color: colors.textOnPrimary },
  toggleRow: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  togglePill: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  togglePillActive: { backgroundColor: colors.primary },
  toggleText: { ...typography.subtitle2, color: colors.textSecondary },
  toggleTextActive: { color: colors.textOnPrimary },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.md, paddingBottom: spacing.xs },
  sectionTitle: { ...typography.overline, color: colors.textMuted },
  sectionTotal: { ...typography.caption, color: colors.textSecondary, fontWeight: '700' },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.xs, ...shadows.xs },
  rowHover: { backgroundColor: colors.surfaceHover },
  store: { ...typography.subtitle1, color: colors.text },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  badge: { ...typography.caption, color: colors.error, fontWeight: '700' },
  total: { ...typography.subtitle1, color: colors.text, fontWeight: '700' },
  empty: { alignItems: 'center', paddingTop: spacing.xxl },
  emptyEmoji: { fontSize: 40, marginBottom: spacing.md },
  emptyText: { ...typography.body1, color: colors.textSecondary },
  emptyHint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  scanOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.45)', alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  scanOverlayText: { ...typography.subtitle2, color: colors.textOnPrimary },
  errorBanner: { marginHorizontal: spacing.lg, marginBottom: spacing.sm, padding: spacing.md, borderRadius: borderRadius.md, backgroundColor: colors.errorSoft ?? '#FEE2E2', borderWidth: 1, borderColor: colors.error },
  errorText: { ...typography.body2, color: colors.error },
  errorHint: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
});
