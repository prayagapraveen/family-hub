import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, TextInput as RNTextInput, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Shop, QuantityUnit } from '../../types/shopping';
import { UNIT_OPTIONS } from '../../types/shopping';
import type { ExtractedReceipt } from '../../types/receipt';
import Button from '../../components/common/Button';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

interface Row {
  name: string;
  quantity: string; // editable text; parsed on import
  unit: QuantityUnit | null;
  checked: boolean;
}

export interface ReceiptImport {
  items: { name: string; quantity: number | null; unit: QuantityUnit | null }[];
  shopId: string | null;
  createShopName: string | null;
}

interface Props {
  visible: boolean;
  receipt: ExtractedReceipt | null;
  shops: Shop[];
  onClose: () => void;
  onImport: (result: ReceiptImport) => void;
  onAddManually: () => void;
}

// null → no unit; tapping the unit pill cycles through the options.
const UNIT_CYCLE: (QuantityUnit | null)[] = [null, ...UNIT_OPTIONS];

export default function ReceiptReviewModal({ visible, receipt, shops, onClose, onImport, onAddManually }: Props) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Row[]>([]);
  const [shopId, setShopId] = useState<string | null>(null);
  const [createShop, setCreateShop] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !receipt) return;
    setRows(
      receipt.items.map((it) => ({
        name: it.name,
        quantity: it.quantity != null ? String(it.quantity) : '',
        unit: it.unit,
        checked: true,
      })),
    );
    // Match the detected shop name to an existing label (case-insensitive).
    const detected = receipt.shopName?.trim() ?? '';
    const match = detected ? shops.find((s) => s.name.toLowerCase() === detected.toLowerCase()) : undefined;
    setShopId(match?.id ?? null);
    setCreateShop(match || !detected ? null : detected);
  }, [visible, receipt, shops]);

  const checkedCount = rows.filter((r) => r.checked).length;

  const setRow = (i: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const cycleUnit = (i: number) => {
    const cur = rows[i].unit;
    const next = UNIT_CYCLE[(UNIT_CYCLE.indexOf(cur) + 1) % UNIT_CYCLE.length];
    setRow(i, { unit: next });
  };

  const submit = () => {
    const items = rows
      .filter((r) => r.checked && r.name.trim())
      .map((r) => {
        const q = r.quantity.trim() ? Number(r.quantity.trim().replace(',', '.')) : null;
        return {
          name: r.name.trim(),
          quantity: q != null && !Number.isNaN(q) && q > 0 ? q : null,
          unit: r.unit,
        };
      });
    onImport({ items, shopId, createShopName: createShop });
  };

  const isEmpty = (receipt?.items.length ?? 0) === 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.heading}>{t('receiptReview.title')}</Text>

          {isEmpty ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>{t('receiptReview.couldNotRead')}</Text>
              <Text style={styles.emptyHint}>{t('receiptReview.tryClearer')}</Text>
              <View style={styles.emptyActions}>
                <Button title={t('common.close')} onPress={onClose} variant="outline" />
                <Button title={t('receiptReview.addManually')} onPress={onAddManually} />
              </View>
            </View>
          ) : (
            <>
              {/* Shop selector */}
              <Text style={styles.label}>{t('receiptReview.shop')}</Text>
              <View style={styles.chipsRow}>
                <Pressable
                  style={[styles.shopChip, shopId === null && !createShop && styles.shopChipActive]}
                  onPress={() => {
                    setShopId(null);
                    setCreateShop(null);
                  }}
                >
                  <Text style={[styles.shopChipText, shopId === null && !createShop && styles.shopChipTextActive]}>{t('receiptReview.none')}</Text>
                </Pressable>
                {shops.map((s) => (
                  <Pressable
                    key={s.id}
                    style={[styles.shopChip, shopId === s.id && styles.shopChipActive]}
                    onPress={() => {
                      setShopId(s.id);
                      setCreateShop(null);
                    }}
                  >
                    <Text style={[styles.shopChipText, shopId === s.id && styles.shopChipTextActive]}>{s.name}</Text>
                  </Pressable>
                ))}
                {createShop ? (
                  <Pressable style={[styles.shopChip, styles.shopChipActive]} onPress={() => setCreateShop(createShop)}>
                    <Text style={styles.shopChipTextActive}>+ {createShop}</Text>
                  </Pressable>
                ) : null}
              </View>

              {/* Items */}
              <Text style={styles.label}>{t('receiptReview.itemsSelected', { count: checkedCount })}</Text>
              <ScrollView style={styles.rows} contentContainerStyle={{ paddingBottom: spacing.sm }}>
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
                    <RNTextInput
                      style={[styles.input, styles.nameInput]}
                      value={r.name}
                      onChangeText={(v) => setRow(i, { name: v })}
                      placeholder={t('billReview.itemPlaceholder')}
                      placeholderTextColor={colors.textDisabled}
                    />
                    <RNTextInput
                      style={[styles.input, styles.qtyInput]}
                      value={r.quantity}
                      onChangeText={(v) => setRow(i, { quantity: v })}
                      placeholder="—"
                      placeholderTextColor={colors.textDisabled}
                      keyboardType="numeric"
                    />
                    <Pressable style={styles.unitPill} onPress={() => cycleUnit(i)} accessibilityLabel={t('addItem.quantity')}>
                      <Text style={styles.unitText}>{r.unit ?? '—'}</Text>
                    </Pressable>
                  </View>
                ))}
              </ScrollView>

              <View style={styles.actions}>
                <View style={styles.actionItem}>
                  <Button title={t('common.cancel')} onPress={onClose} variant="outline" fullWidth />
                </View>
                <View style={styles.actionItem}>
                  <Button title={t('receiptReview.addN', { count: checkedCount })} onPress={submit} fullWidth disabled={checkedCount === 0} />
                </View>
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  card: { width: '100%', maxWidth: 520, maxHeight: '90%', backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.md },
  heading: { ...typography.h2, color: colors.text, marginBottom: spacing.sm },
  label: { ...typography.label, color: colors.textSecondary, marginTop: spacing.md, marginBottom: spacing.xs },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  shopChip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  shopChipActive: { backgroundColor: colors.primary },
  shopChipText: { ...typography.subtitle2, color: colors.textSecondary },
  shopChipTextActive: { ...typography.subtitle2, color: colors.textOnPrimary },
  rows: { maxHeight: 320, marginTop: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xs },
  checkbox: { width: 22, height: 22, borderRadius: borderRadius.sm, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  check: { color: colors.textOnPrimary, fontSize: 13, fontWeight: '700', lineHeight: 15 },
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
  nameInput: { flex: 1 },
  qtyInput: { width: 56, textAlign: 'center' },
  unitPill: { minWidth: 44, paddingHorizontal: spacing.sm, paddingVertical: 8, borderRadius: borderRadius.sm, backgroundColor: colors.surfaceVariant, alignItems: 'center' },
  unitText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  actionItem: { flex: 1 },
  emptyBox: { paddingVertical: spacing.lg, alignItems: 'center', gap: spacing.xs },
  emptyText: { ...typography.body1, color: colors.text },
  emptyHint: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.md },
  emptyActions: { flexDirection: 'row', gap: spacing.sm },
});
