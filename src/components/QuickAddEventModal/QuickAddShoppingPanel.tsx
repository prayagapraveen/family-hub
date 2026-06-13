import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput as RNTextInput, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId } from '../../store/slices/familySlice';
import { selectShops } from '../../store/slices/shopsSlice';
import {
  selectShoppingPresets,
  addShoppingItem,
  deleteShoppingItem,
} from '../../store/slices/shoppingSlice';
import Button from '../common/Button';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface Props {
  onClose: () => void;
}

interface AddedRef {
  id: string;
  title: string;
}

/**
 * Rapid multi-item add for the shopping list, shown when the Quick-Add modal is
 * toggled to "Shop". Each Enter / chip tap adds an item immediately (so it lands
 * on the shared list and records who added it), and shows it in a running
 * "Added now" strip you can undo. Items default to title-only for speed.
 */
export function QuickAddShoppingPanel({ onClose }: Props) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((state) => state.auth.user?.uid);
  const shops = useAppSelector(selectShops);
  const presets = useAppSelector(selectShoppingPresets);

  const [text, setText] = useState('');
  const [shopId, setShopId] = useState<string | null>(null);
  const [added, setAdded] = useState<AddedRef[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setText('');
    setShopId(null);
    setAdded([]);
  }, []);

  const addItem = async (raw: string) => {
    const title = raw.trim();
    if (!title || !familyId || !currentUid || busy) return;
    setBusy(true);
    try {
      const id = await dispatch(
        addShoppingItem({ familyId, byUid: currentUid, input: { title, shopId } }),
      ).unwrap();
      setAdded((prev) => [{ id, title }, ...prev]);
      setText('');
    } catch {
      // leave the text in place so the user can retry
    } finally {
      setBusy(false);
    }
  };

  const undo = (ref: AddedRef) => {
    if (!familyId) return;
    dispatch(deleteShoppingItem({ familyId, itemId: ref.id }));
    setAdded((prev) => prev.filter((a) => a.id !== ref.id));
  };

  return (
    <>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('quickAddShop.title')}</Text>
        <Pressable onPress={onClose} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel={t('common.close')}>
          <Text style={styles.closeText}>×</Text>
        </Pressable>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
        {/* Optional shop tag applied to items added next */}
        {shops.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('quickAddShop.shopOptional')}</Text>
            <View style={styles.chipsRow}>
              <Pressable
                style={[styles.chip, shopId === null && styles.chipActive]}
                onPress={() => setShopId(null)}
              >
                <Text style={[styles.chipText, shopId === null && styles.chipTextActive]}>{t('quickAddShop.any')}</Text>
              </Pressable>
              {shops.map((s) => (
                <Pressable
                  key={s.id}
                  style={[styles.chip, shopId === s.id && styles.chipActive]}
                  onPress={() => setShopId(shopId === s.id ? null : s.id)}
                >
                  <Text style={[styles.chipText, shopId === s.id && styles.chipTextActive]}>{s.name}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {/* Item input — Enter adds and clears for the next */}
        <Text style={styles.sectionLabel}>{t('quickAddShop.item')}</Text>
        <View style={styles.addRow}>
          <RNTextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder={t('quickAddShop.placeholder')}
            placeholderTextColor={colors.textDisabled}
            autoFocus
            maxLength={80}
            returnKeyType="done"
            blurOnSubmit={false}
            onSubmitEditing={() => addItem(text)}
            accessibilityLabel={t('quickAddShop.item')}
          />
          <Button title={t('common.add')} onPress={() => addItem(text)} size="sm" disabled={busy || !text.trim()} />
        </View>

        {/* Frequently-added presets — tap to add instantly */}
        {presets.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('quickAddShop.quickItems')}</Text>
            <View style={styles.chipsRow}>
              {presets.map((p) => (
                <Pressable key={p.id} style={styles.presetChip} onPress={() => addItem(p.name)}>
                  <Text style={styles.presetChipText}>{p.name}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {/* Running list of what was added in this session */}
        {added.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('quickAddShop.addedNow', { count: added.length })}</Text>
            <View style={styles.chipsRow}>
              {added.map((a) => (
                <View key={a.id} style={styles.addedChip}>
                  <Text style={styles.addedChipText} numberOfLines={1}>{a.title}</Text>
                  <Pressable onPress={() => undo(a)} hitSlop={8} accessibilityRole="button" accessibilityLabel={a.title}>
                    <Text style={styles.addedChipX}>×</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <View style={{ flex: 1 }} />
        <Button title={t('common.done')} onPress={onClose} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerTitle: { ...typography.h3, color: colors.text, flex: 1 },
  closeBtn: { width: 36, height: 36, borderRadius: borderRadius.full, justifyContent: 'center', alignItems: 'center' },
  closeText: { fontSize: 24, fontWeight: '500', color: colors.textMuted },
  body: { flexGrow: 0 },
  bodyContent: { padding: spacing.lg, gap: spacing.xs },
  section: { marginTop: spacing.sm },
  sectionLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs, marginTop: spacing.xs },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    ...typography.body1,
    flex: 1,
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
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, alignItems: 'center' },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary },
  presetChip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  presetChipText: { ...typography.subtitle2, color: colors.textSecondary },
  addedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    maxWidth: '100%',
  },
  addedChipText: { ...typography.caption, fontWeight: '600', color: colors.primary, maxWidth: 140 },
  addedChipX: { color: colors.primary, fontSize: 16, fontWeight: '700' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    gap: spacing.sm,
  },
});
