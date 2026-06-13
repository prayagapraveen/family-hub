import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, TextInput as RNTextInput, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Shop, ShoppingItem, ShoppingPreset, QuantityUnit } from '../../types/shopping';
import { UNIT_OPTIONS } from '../../types/shopping';
import type { AddShoppingItemInput } from '../../services/firebase/shoppingService';
import Button from '../../components/common/Button';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: AddShoppingItemInput) => void;
  shops: Shop[];
  presets: ShoppingPreset[];
  initial?: ShoppingItem | null;
  initialShopId?: string | null;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function AddEditItemModal({
  visible,
  onClose,
  onSubmit,
  shops,
  presets,
  initial,
  initialShopId,
}: Props) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<QuantityUnit | null>(null);
  const [shopId, setShopId] = useState<string | null>(null);
  const [neededBy, setNeededBy] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const titleRef = useRef<RNTextInput>(null);

  // Reset the form whenever the modal opens (for add) or the edit target changes.
  useEffect(() => {
    if (!visible) return;
    setTitle(initial?.title ?? '');
    setQuantity(initial?.quantity != null ? String(initial.quantity) : '');
    setUnit(initial?.unit ?? null);
    setShopId(initial?.shopId ?? initialShopId ?? null);
    setNeededBy(initial?.neededBy ?? '');
    setNotes(initial?.notes ?? '');
    setError(null);
    setJustAdded(null);
  }, [visible, initial, initialShopId]);

  const isEdit = Boolean(initial);

  const submit = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setError(t('addItem.errName'));
      return;
    }
    if (neededBy && !DATE_RE.test(neededBy.trim())) {
      setError(t('addItem.errDate'));
      return;
    }
    const qty = quantity.trim() ? Number(quantity.trim()) : null;
    if (qty != null && (Number.isNaN(qty) || qty <= 0)) {
      setError(t('addItem.errQty'));
      return;
    }
    onSubmit({
      title: trimmed,
      quantity: qty,
      unit: qty != null ? unit ?? 'pcs' : null,
      shopId: shopId ?? null,
      neededBy: neededBy.trim() ? neededBy.trim() : null,
      notes: notes.trim() ? notes.trim() : null,
    });

    if (isEdit) return; // parent closes the modal after an edit

    // Add mode: stay open and reset for the next item so several can be added
    // in a row. Keep the chosen shop so a whole COOP run is one shop pick.
    setJustAdded(trimmed);
    setTitle('');
    setQuantity('');
    setUnit(null);
    setNeededBy('');
    setNotes('');
    setError(null);
    requestAnimationFrame(() => titleRef.current?.focus());
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.heading}>{isEdit ? t('addItem.editTitle') : t('addItem.addTitle')}</Text>

            {/* Title */}
            <Text style={styles.label}>{t('addItem.itemLabel')}</Text>
            <RNTextInput
              ref={titleRef}
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder={t('addItem.itemPlaceholder')}
              placeholderTextColor={colors.textDisabled}
              autoFocus
              maxLength={80}
              returnKeyType={isEdit ? 'done' : 'next'}
              blurOnSubmit={isEdit}
              onSubmitEditing={submit}
              accessibilityLabel={t('addItem.itemLabel')}
            />
            {!isEdit && justAdded ? <Text style={styles.addedHint}>{t('addItem.added', { name: justAdded })}</Text> : null}

            {/* Preset quick-picks */}
            {!isEdit && presets.length > 0 ? (
              <View style={styles.chipWrap}>
                {presets.map((p) => (
                  <Pressable key={p.id} style={styles.presetChip} onPress={() => setTitle(p.name)}>
                    <Text style={styles.presetChipText}>{p.name}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {/* Quantity + unit */}
            <Text style={styles.label}>{t('addItem.quantity')}</Text>
            <View style={styles.qtyRow}>
              <RNTextInput
                style={[styles.input, styles.qtyInput]}
                value={quantity}
                onChangeText={setQuantity}
                placeholder="—"
                placeholderTextColor={colors.textDisabled}
                keyboardType="numeric"
                accessibilityLabel={t('addItem.quantity')}
              />
              <View style={styles.chipRowInline}>
                {UNIT_OPTIONS.map((u) => (
                  <Pressable
                    key={u}
                    style={[styles.unitChip, unit === u && styles.unitChipActive]}
                    onPress={() => setUnit(unit === u ? null : u)}
                  >
                    <Text style={[styles.unitChipText, unit === u && styles.unitChipTextActive]}>{u}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Shop */}
            {shops.length > 0 ? (
              <>
                <Text style={styles.label}>{t('addItem.shop')}</Text>
                <View style={styles.chipWrap}>
                  {shops.map((s) => (
                    <Pressable
                      key={s.id}
                      style={[styles.shopChip, shopId === s.id && styles.shopChipActive]}
                      onPress={() => setShopId(shopId === s.id ? null : s.id)}
                    >
                      <Text style={[styles.shopChipText, shopId === s.id && styles.shopChipTextActive]}>{s.name}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}

            {/* Need by */}
            <Text style={styles.label}>{t('addItem.needBy')}</Text>
            <RNTextInput
              style={styles.input}
              value={neededBy}
              onChangeText={setNeededBy}
              placeholder={t('addItem.datePlaceholder')}
              placeholderTextColor={colors.textDisabled}
              {...(Platform.OS === 'web' ? ({ type: 'date' } as object) : {})}
              accessibilityLabel={t('addItem.needBy')}
            />

            {/* Notes */}
            <Text style={styles.label}>{t('addItem.notes')}</Text>
            <RNTextInput
              style={[styles.input, styles.notesInput]}
              value={notes}
              onChangeText={setNotes}
              placeholder={t('addItem.notesPlaceholder')}
              placeholderTextColor={colors.textDisabled}
              maxLength={200}
              multiline
              accessibilityLabel={t('addItem.notes')}
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.actions}>
              <View style={styles.actionItem}>
                <Button title={isEdit ? t('common.cancel') : t('common.done')} onPress={onClose} variant="outline" fullWidth />
              </View>
              <View style={styles.actionItem}>
                <Button title={isEdit ? t('common.save') : t('common.add')} onPress={submit} fullWidth />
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
  card: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    ...shadows.md,
  },
  content: { padding: spacing.lg },
  heading: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs, marginTop: spacing.sm },
  input: {
    ...typography.body1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    color: colors.text,
    backgroundColor: colors.surface,
    minHeight: 44,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  notesInput: { minHeight: 64, textAlignVertical: 'top' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  qtyInput: { width: 80 },
  chipRowInline: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, flex: 1 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  presetChip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  presetChipText: { ...typography.subtitle2, color: colors.textSecondary },
  unitChip: { paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  unitChipActive: { backgroundColor: colors.primary },
  unitChipText: { ...typography.caption, color: colors.textSecondary },
  unitChipTextActive: { color: colors.textOnPrimary },
  shopChip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  shopChipActive: { backgroundColor: colors.primary },
  shopChipText: { ...typography.subtitle2, color: colors.textSecondary },
  shopChipTextActive: { color: colors.textOnPrimary },
  addedHint: { ...typography.caption, color: colors.primary, fontWeight: '600', marginTop: spacing.xs },
  error: { ...typography.caption, color: colors.error, marginTop: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  actionItem: { flex: 1 },
});
