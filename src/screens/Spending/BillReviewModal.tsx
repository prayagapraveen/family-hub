import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, TextInput as RNTextInput, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Shop, QuantityUnit } from '../../types/shopping';
import { UNIT_OPTIONS } from '../../types/shopping';
import type { ExtractedReceipt } from '../../types/receipt';
import type { AddBillInput } from '../../services/firebase/billService';
import Button from '../../components/common/Button';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

const DEFAULT_CURRENCY = 'CHF';
const UNIT_CYCLE: (QuantityUnit | null)[] = [null, ...UNIT_OPTIONS];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

interface Row {
  name: string;
  quantity: string;
  unit: QuantityUnit | null;
  price: string;
  checked: boolean;
}

interface Props {
  visible: boolean;
  receipt: ExtractedReceipt | null;
  shops: Shop[];
  todayIso: string;
  batchRemaining?: number;
  onClose: () => void;
  onSave: (input: AddBillInput) => void;
}

export default function BillReviewModal({ visible, receipt, shops, todayIso, batchRemaining, onClose, onSave }: Props) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Row[]>([]);
  const [storeName, setStoreName] = useState('');
  const [shopId, setShopId] = useState<string | null>(null);
  const [date, setDate] = useState(todayIso);
  const [total, setTotal] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !receipt) return;
    setRows(
      receipt.items.map((it) => ({
        name: it.name,
        quantity: it.quantity != null ? String(it.quantity) : '',
        unit: it.unit,
        price: it.price != null ? String(it.price) : '',
        checked: true,
      })),
    );
    const detected = receipt.shopName?.trim() ?? '';
    const match = detected ? shops.find((s) => s.name.toLowerCase() === detected.toLowerCase()) : undefined;
    setShopId(match?.id ?? null);
    setStoreName(match?.name ?? detected);
    setDate(receipt.date ?? todayIso);
    setTotal(receipt.total != null ? String(receipt.total) : '');
    setError(null);
  }, [visible, receipt, shops, todayIso]);

  const setRow = (i: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const num = (s: string): number | null => {
    const v = s.trim() ? Number(s.trim().replace(',', '.')) : null;
    return v != null && !Number.isNaN(v) ? v : null;
  };

  const save = () => {
    if (!storeName.trim()) {
      setError(t('billReview.errStore'));
      return;
    }
    if (!DATE_RE.test(date.trim())) {
      setError(t('billReview.errDate'));
      return;
    }
    const items = rows
      .filter((r) => r.checked && r.name.trim())
      .map((r) => ({ name: r.name.trim(), quantity: num(r.quantity), unit: r.unit, price: num(r.price) }));
    const totalValue =
      num(total) ?? items.reduce((s, it) => s + (it.price ?? 0), 0);
    onSave({
      shopId,
      storeName: storeName.trim(),
      purchasedAt: date.trim(),
      total: totalValue,
      currency: DEFAULT_CURRENCY,
      items,
    });
  };

  const checkedCount = rows.filter((r) => r.checked).length;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.heading}>{t('billReview.title')}</Text>
            {batchRemaining && batchRemaining > 1 ? (
              <Text style={styles.batchHint}>{t('billReview.batchHint', { count: batchRemaining })}</Text>
            ) : null}

            <Text style={styles.label}>{t('billReview.store')}</Text>
            <RNTextInput
              style={styles.input}
              value={storeName}
              onChangeText={(t) => {
                setStoreName(t);
                setShopId(null);
              }}
              placeholder={t('billReview.storePlaceholder')}
              placeholderTextColor={colors.textDisabled}
            />
            {shops.length > 0 ? (
              <View style={styles.chipsRow}>
                {shops.map((s) => (
                  <Pressable
                    key={s.id}
                    style={[styles.chip, shopId === s.id && styles.chipActive]}
                    onPress={() => {
                      setShopId(s.id);
                      setStoreName(s.name);
                    }}
                  >
                    <Text style={[styles.chipText, shopId === s.id && styles.chipTextActive]}>{s.name}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={styles.label}>{t('billReview.date')}</Text>
                <RNTextInput
                  style={styles.input}
                  value={date}
                  onChangeText={setDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textDisabled}
                  {...(Platform.OS === 'web' ? ({ type: 'date' } as object) : {})}
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>{t('billReview.total', { ccy: DEFAULT_CURRENCY })}</Text>
                <RNTextInput
                  style={styles.input}
                  value={total}
                  onChangeText={setTotal}
                  placeholder="0.00"
                  placeholderTextColor={colors.textDisabled}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <Text style={styles.label}>{t('billReview.items', { count: checkedCount })}</Text>
            {rows.map((r, i) => (
              <View key={i} style={styles.row}>
                <Pressable
                  onPress={() => setRow(i, { checked: !r.checked })}
                  style={[styles.checkbox, r.checked && styles.checkboxOn]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: r.checked }}
                  hitSlop={8}
                >
                  {r.checked ? <Text style={styles.check}>✓</Text> : null}
                </Pressable>
                <RNTextInput style={[styles.input, styles.nameInput]} value={r.name} onChangeText={(v) => setRow(i, { name: v })} placeholder={t('billReview.itemPlaceholder')} placeholderTextColor={colors.textDisabled} />
                <RNTextInput style={[styles.input, styles.qtyInput]} value={r.quantity} onChangeText={(t) => setRow(i, { quantity: t })} placeholder="—" placeholderTextColor={colors.textDisabled} keyboardType="numeric" />
                <Pressable
                  style={styles.unitPill}
                  onPress={() => setRow(i, { unit: UNIT_CYCLE[(UNIT_CYCLE.indexOf(r.unit) + 1) % UNIT_CYCLE.length] })}
                >
                  <Text style={styles.unitText}>{r.unit ?? '—'}</Text>
                </Pressable>
                <RNTextInput style={[styles.input, styles.priceInput]} value={r.price} onChangeText={(t) => setRow(i, { price: t })} placeholder="0.00" placeholderTextColor={colors.textDisabled} keyboardType="numeric" />
              </View>
            ))}

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.actions}>
              <View style={styles.actionItem}>
                <Button title={batchRemaining && batchRemaining > 1 ? t('common.skip') : t('common.cancel')} onPress={onClose} variant="outline" fullWidth />
              </View>
              <View style={styles.actionItem}>
                <Button title={t('billReview.saveBill')} onPress={save} fullWidth />
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  card: { width: '100%', maxWidth: 560, maxHeight: '92%', backgroundColor: colors.surface, borderRadius: borderRadius.lg, ...shadows.md },
  content: { padding: spacing.lg },
  heading: { ...typography.h2, color: colors.text, marginBottom: spacing.xs },
  batchHint: { ...typography.caption, color: colors.primary, marginBottom: spacing.sm },
  label: { ...typography.label, color: colors.textSecondary, marginTop: spacing.md, marginBottom: spacing.xs },
  input: {
    ...typography.body2,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    color: colors.text,
    backgroundColor: colors.surface,
    minHeight: 40,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  chipActive: { backgroundColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  chipTextActive: { ...typography.caption, color: colors.textOnPrimary, fontWeight: '600' },
  twoCol: { flexDirection: 'row', gap: spacing.sm },
  col: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xs },
  checkbox: { width: 22, height: 22, borderRadius: borderRadius.sm, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  check: { color: colors.textOnPrimary, fontSize: 13, fontWeight: '700', lineHeight: 15 },
  nameInput: { flex: 1 },
  qtyInput: { width: 44, textAlign: 'center' },
  priceInput: { width: 60, textAlign: 'right' },
  unitPill: { minWidth: 40, paddingHorizontal: spacing.xs, paddingVertical: 8, borderRadius: borderRadius.sm, backgroundColor: colors.surfaceVariant, alignItems: 'center' },
  unitText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  error: { ...typography.caption, color: colors.error, marginTop: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  actionItem: { flex: 1 },
});
