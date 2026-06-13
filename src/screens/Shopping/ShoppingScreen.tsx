import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, SectionList, Pressable, ScrollView, Platform, ActivityIndicator, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId, selectMembers } from '../../store/slices/familySlice';
import {
  selectVisibleItems,
  selectActiveShopId,
  selectShoppingPresets,
  setActiveShop,
  addShoppingItem,
  updateShoppingItem,
  deleteShoppingItem,
  togglePurchased,
  sweepShoppingArchive,
} from '../../store/slices/shoppingSlice';
import {
  selectShops,
  seedDefaultShops,
  addShop,
  renameShop,
  removeShop,
} from '../../store/slices/shopsSlice';
import type { ShoppingItem } from '../../types/shopping';
import type { AddShoppingItemInput } from '../../services/firebase/shoppingService';
import { format, parseISO } from 'date-fns';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import MemberAvatar from '../../components/MemberAvatar';
import AddEditItemModal from './AddEditItemModal';
import ManageShopsModal from './ManageShopsModal';
import ReceiptReviewModal from './ReceiptReviewModal';
import type { ReceiptImport } from './ReceiptReviewModal';
import { receiptOcrService } from '../../services/receiptOcrService';
import type { ExtractedReceipt } from '../../types/receipt';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

// "2026-06-15" -> "15 Jun" for this year, "15 Jun 2027" otherwise.
function formatNeededBy(iso: string): string {
  try {
    const d = parseISO(iso);
    const sameYear = d.getFullYear() === new Date().getFullYear();
    return format(d, sameYear ? 'd MMM' : 'd MMM yyyy');
  } catch {
    return iso;
  }
}

// Web-only file picker (image or PDF), opens the camera on mobile browsers.
function pickReceiptFile(): Promise<File | null> {
  return new Promise((resolve) => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      resolve(null);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,application/pdf';
    (input as unknown as { capture?: string }).capture = 'environment';
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.click();
  });
}

export default function ShoppingScreen() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((state) => state.auth.user?.uid);
  const items = useAppSelector(selectVisibleItems);
  const shops = useAppSelector(selectShops);
  const members = useAppSelector(selectMembers);
  const presets = useAppSelector(selectShoppingPresets);
  const activeShopId = useAppSelector(selectActiveShopId);

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ShoppingItem | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ExtractedReceipt | null>(null);

  // Lazy, idempotent: seed default shops on first open and archive stale items.
  useEffect(() => {
    if (!familyId) return;
    dispatch(seedDefaultShops(familyId));
    dispatch(sweepShoppingArchive(familyId));
  }, [dispatch, familyId]);

  const memberByUid = useMemo(
    () => Object.fromEntries(members.filter((m) => m.uid).map((m) => [m.uid as string, m])),
    [members],
  );

  // Denser rows once the list grows, so more items fit on screen.
  const dense = items.length > 8;

  // Group the (already filter+sorted) items by shop into SectionList sections,
  // in shop order, with untagged items last. When a single shop is filtered we
  // still emit one section but hide its header (the chip already names it).
  const sections = useMemo(() => {
    const byShop = new Map<string, ShoppingItem[]>();
    for (const it of items) {
      const key = it.shopId ?? '__none__';
      const list = byShop.get(key);
      if (list) list.push(it);
      else byShop.set(key, [it]);
    }
    const out: { key: string; title: string; data: ShoppingItem[] }[] = [];
    for (const s of shops) {
      const data = byShop.get(s.id);
      if (data && data.length) out.push({ key: s.id, title: s.name, data });
    }
    const none = byShop.get('__none__');
    if (none && none.length) out.push({ key: '__none__', title: t('shoppingList.noShop'), data: none });
    return out;
  }, [items, shops, t]);

  if (!familyId || !currentUid) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>{t('common.loading')}</Text>
      </View>
    );
  }

  const handleAdd = (input: AddShoppingItemInput) => {
    // The modal stays open after each add (it resets itself) so several items
    // can be added in a row; the user closes it with "Done".
    dispatch(addShoppingItem({ familyId, byUid: currentUid, input }));
  };

  const handleScan = async () => {
    const file = await pickReceiptFile();
    if (!file) return;
    setScanning(true);
    try {
      const result = await receiptOcrService.recognize(file);
      setScanResult(result);
    } catch (e) {
      Alert.alert(t('receiptReview.couldNotRead'), (e as Error)?.message ?? t('receiptReview.tryClearer'));
    } finally {
      setScanning(false);
    }
  };

  const handleReceiptImport = async ({ items: chosen, shopId, createShopName }: ReceiptImport) => {
    let targetShopId = shopId;
    if (createShopName) {
      try {
        targetShopId = await dispatch(addShop({ familyId, name: createShopName, byUid: currentUid })).unwrap();
      } catch {
        targetShopId = null;
      }
    }
    for (const it of chosen) {
      dispatch(
        addShoppingItem({
          familyId,
          byUid: currentUid,
          input: { title: it.name, quantity: it.quantity, unit: it.unit, shopId: targetShopId },
        }),
      );
    }
    setScanResult(null);
  };

  const handleEditSubmit = (input: AddShoppingItemInput) => {
    if (!editTarget) return;
    dispatch(
      updateShoppingItem({
        familyId,
        itemId: editTarget.id,
        byUid: currentUid,
        data: {
          title: input.title,
          quantity: input.quantity ?? null,
          unit: input.unit ?? null,
          shopId: input.shopId ?? null,
          neededBy: input.neededBy ?? null,
          notes: input.notes ?? null,
        },
      }),
    );
    setEditTarget(null);
  };

  const renderItem = ({ item }: { item: ShoppingItem }) => {
    const qtyLabel =
      item.quantity != null ? `${item.quantity}${item.unit && item.unit !== 'pcs' ? ` ${item.unit}` : item.unit === 'pcs' ? ' pcs' : ''}` : null;
    const adder = item.addedBy ? memberByUid[item.addedBy] : null;
    const adderName = adder ? adder.name : item.addedBy === currentUid ? t('shoppingList.you') : null;
    return (
      <Pressable
        onPress={() => setEditTarget(item)}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${item.title}`}
        style={({ hovered }: { hovered?: boolean }) => [styles.row, dense && styles.rowDense, hovered && styles.rowHover]}
      >
        <Pressable
          onPress={() =>
            dispatch(togglePurchased({ familyId, itemId: item.id, purchased: !item.purchased, byUid: currentUid }))
          }
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.purchased }}
          accessibilityLabel={`Mark ${item.title} ${item.purchased ? 'not bought' : 'bought'}`}
          style={[styles.checkbox, dense && styles.checkboxDense, item.purchased && styles.checkboxChecked]}
          hitSlop={8}
        >
          {item.purchased ? <Text style={styles.checkmark}>✓</Text> : null}
        </Pressable>

        <View style={styles.itemBody}>
          <Text style={[styles.itemTitle, item.purchased && styles.itemTitleDone]} numberOfLines={1}>
            {item.title}
          </Text>
          {qtyLabel || item.neededBy ? (
            <View style={styles.metaRow}>
              {qtyLabel ? <Text style={styles.metaText}>{qtyLabel}</Text> : null}
              {item.neededBy ? <Text style={styles.metaText}>· {t('shoppingList.by', { date: formatNeededBy(item.neededBy) })}</Text> : null}
            </View>
          ) : null}
        </View>

        {adderName ? (
          <View style={styles.adderTag}>
            {adder ? <MemberAvatar name={adder.name} color={adder.avatarColor} emoji={adder.emoji} size="small" /> : null}
            <Text style={styles.adderName} numberOfLines={1}>{adderName}</Text>
          </View>
        ) : null}

        <Pressable
          onPress={() => dispatch(deleteShoppingItem({ familyId, itemId: item.id }))}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${item.title}`}
          style={styles.deleteBtn}
          hitSlop={8}
        >
          <Text style={styles.deleteText}>✕</Text>
        </Pressable>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={760}>
        {/* Shop filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <Pressable
            style={[styles.filterChip, activeShopId === null && styles.filterChipActive]}
            onPress={() => dispatch(setActiveShop(null))}
          >
            <Text style={[styles.filterChipText, activeShopId === null && styles.filterChipTextActive]}>{t('shoppingList.all')}</Text>
          </Pressable>
          {shops.map((s) => (
            <Pressable
              key={s.id}
              style={[styles.filterChip, activeShopId === s.id && styles.filterChipActive]}
              onPress={() => dispatch(setActiveShop(s.id))}
            >
              <Text style={[styles.filterChipText, activeShopId === s.id && styles.filterChipTextActive]}>{s.name}</Text>
            </Pressable>
          ))}
          <Pressable style={styles.manageChip} onPress={() => setManageOpen(true)} accessibilityLabel={t('manageShops.title')}>
            <Text style={styles.manageChipText}>⚙ {t('shoppingList.manage')}</Text>
          </Pressable>
          {Platform.OS === 'web' ? (
            <Pressable style={styles.manageChip} onPress={handleScan} accessibilityLabel={t('shoppingList.scanReceipt')}>
              <Text style={styles.manageChipText}>🧾 {t('shoppingList.scanReceipt')}</Text>
            </Pressable>
          ) : null}
        </ScrollView>

        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) =>
            // Hide headers when a single shop is filtered — the chip already names it.
            activeShopId ? null : (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionHeaderText}>{section.title}</Text>
                <Text style={styles.sectionCount}>{section.data.length}</Text>
              </View>
            )
          }
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🛒</Text>
              <Text style={styles.emptyText}>
                {activeShopId ? t('shoppingList.emptyShop') : t('shoppingList.emptyAll')}
              </Text>
              <Text style={styles.emptyHint}>{t('shoppingList.emptyHint')}</Text>
            </View>
          }
        />
      </ResponsiveContainer>

      <Pressable
        style={styles.fab}
        onPress={() => setAddOpen(true)}
        accessibilityLabel={t('addItem.addTitle')}
        accessibilityRole="button"
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      <AddEditItemModal
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        onSubmit={handleAdd}
        shops={shops}
        presets={presets}
        initialShopId={activeShopId}
      />

      <AddEditItemModal
        visible={editTarget !== null}
        onClose={() => setEditTarget(null)}
        onSubmit={handleEditSubmit}
        shops={shops}
        presets={presets}
        initial={editTarget}
      />

      <ManageShopsModal
        visible={manageOpen}
        onClose={() => setManageOpen(false)}
        shops={shops}
        onAdd={(name) => dispatch(addShop({ familyId, name, byUid: currentUid }))}
        onRename={(shopId, name) => dispatch(renameShop({ familyId, shopId, name, byUid: currentUid }))}
        onRemove={(shop) => dispatch(removeShop({ familyId, shopId: shop.id, byUid: currentUid }))}
      />

      <ReceiptReviewModal
        visible={scanResult !== null}
        receipt={scanResult}
        shops={shops}
        onClose={() => setScanResult(null)}
        onImport={handleReceiptImport}
        onAddManually={() => {
          setScanResult(null);
          setAddOpen(true);
        }}
      />

      {scanning ? (
        <View style={styles.scanOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.scanOverlayText}>{t('spending.reading')} {t('spending.onDevice')}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  chipRow: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, alignItems: 'center' },
  filterChip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  filterChipActive: { backgroundColor: colors.primary },
  filterChipText: { ...typography.subtitle2, color: colors.textSecondary },
  filterChipTextActive: { color: colors.textOnPrimary },
  manageChip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, borderWidth: 1, borderColor: colors.border },
  manageChipText: { ...typography.subtitle2, color: colors.textSecondary },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 96 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  sectionHeaderText: { ...typography.overline, color: colors.textMuted },
  sectionCount: { ...typography.caption, color: colors.textMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
    ...shadows.xs,
  },
  rowDense: { paddingVertical: 6, marginBottom: 4 },
  rowHover: { backgroundColor: colors.surfaceHover },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  checkboxDense: { width: 20, height: 20, marginRight: spacing.sm },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkmark: { color: colors.textOnPrimary, fontSize: 14, fontWeight: '700', lineHeight: 16 },
  itemBody: { flex: 1 },
  itemTitle: { ...typography.subtitle1, color: colors.text },
  itemTitleDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: 1 },
  metaText: { ...typography.caption, color: colors.textSecondary },
  adderTag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginHorizontal: spacing.sm, maxWidth: 110 },
  adderName: { ...typography.caption, color: colors.textMuted, flexShrink: 1 },
  deleteBtn: { padding: spacing.sm, marginLeft: spacing.xs },
  deleteText: { ...typography.subtitle2, color: colors.textMuted },
  empty: { alignItems: 'center', paddingTop: spacing.xxl },
  emptyEmoji: { fontSize: 40, marginBottom: spacing.md },
  emptyText: { ...typography.body1, color: colors.textSecondary },
  emptyHint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.md,
  },
  fabText: { fontSize: 28, color: colors.textOnPrimary, lineHeight: 30, fontWeight: '300' },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  scanOverlayText: { ...typography.subtitle2, color: colors.textOnPrimary },
});
