import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { SpendingStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectBillById, deleteBill, updateBillItems } from '../../store/slices/billSlice';
import { selectFamilyId } from '../../store/slices/familySlice';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import Button from '../../components/common/Button';
import LoadingIndicator from '../../components/LoadingIndicator';
import { confirmDestructive } from '../../utils/confirm';
import { translateItemName } from '../../utils/billDictionary';
import { inferTier, effectiveTier, PRODUCT_TIERS } from '../../utils/productTier';
import type { ProductTier } from '../../types/bill';
import type { Language } from '../../i18n';
import { format, parseISO } from 'date-fns';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Nav = NativeStackNavigationProp<SpendingStackParamList, 'BillDetail'>;
type Rt = RouteProp<SpendingStackParamList, 'BillDetail'>;

const money = (n: number | null, ccy: string) => (n != null ? `${ccy} ${n.toFixed(2)}` : '—');

export default function BillDetailScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Rt>();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((s) => s.auth.user?.uid);
  const bill = useAppSelector((s) => selectBillById(s, route.params.billId));
  const translateItems = useAppSelector((s) => s.settings.translateBillItems);
  const lang = i18n.language as Language;

  if (!bill) return <LoadingIndicator message={t('common.loading')} />;
  const ccy = bill.currency || 'CHF';

  // Persist a per-item tier override (used by fair price comparison).
  const setTier = (index: number, tier: ProductTier) => {
    if (!familyId || !currentUid) return;
    const items = bill.items.map((it, i) => (i === index ? { ...it, tier } : it));
    dispatch(updateBillItems({ familyId, byUid: currentUid, billId: bill.id, items }));
  };

  const handleDelete = () =>
    confirmDestructive(t('spending.deleteBillTitle'), t('billDetail.deleteMsg'), () => {
      if (familyId) dispatch(deleteBill({ familyId, billId: bill.id }));
      navigation.goBack();
    });

  const qtyLabel = (q: number | null, u: string | null) =>
    q != null ? `${q}${u && u !== 'pcs' ? ` ${u}` : u === 'pcs' ? ' pcs' : ''}` : '';

  return (
    <ResponsiveContainer style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.store}>{bill.storeName || '—'}</Text>
        <Text style={styles.meta}>
          {(() => {
            try {
              return format(parseISO(bill.purchasedAt), 'EEEE, d MMM yyyy');
            } catch {
              return bill.purchasedAt;
            }
          })()}
        </Text>
        <Text style={styles.total}>{money(bill.total, ccy)}</Text>

        <View style={styles.divider} />

        {bill.items.map((it, i) => {
          // Phase B: optional dictionary translation under the original name —
          // only for genuine purchased lines (both a price and a quantity
          // present), on when the setting is on and the item is in another
          // language. Lines missing money or qty are treated as non-items.
          const isPurchasedItem = it.price != null && it.quantity != null;
          const translation =
            translateItems && isPurchasedItem ? translateItemName(it.name, lang) : null;
          const selectedTier = effectiveTier(it);
          const lowConfidence = it.tier == null && inferTier(it.name).confidence === 'low';
          return (
            <View key={i} style={styles.itemRow}>
              <View style={styles.itemMain}>
                <View style={styles.itemTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{it.name}</Text>
                    {translation ? <Text style={styles.itemTranslation}>{translation.text}</Text> : null}
                    {qtyLabel(it.quantity, it.unit) ? <Text style={styles.itemMeta}>{qtyLabel(it.quantity, it.unit)}</Text> : null}
                  </View>
                  <Text style={styles.itemPrice}>{money(it.price, ccy)}</Text>
                </View>
                {isPurchasedItem ? (
                  <View style={styles.tierRow}>
                    {PRODUCT_TIERS.map((tier) => {
                      const active = tier === selectedTier;
                      return (
                        <Pressable
                          key={tier}
                          onPress={() => setTier(i, tier)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={[styles.tierChip, active && styles.tierChipActive]}
                        >
                          <Text style={[styles.tierChipText, active && styles.tierChipTextActive]}>
                            {t(`productTier.${tier}`)}
                          </Text>
                        </Pressable>
                      );
                    })}
                    {lowConfidence ? <Text style={styles.tierHint}>{t('productTier.lowConfidence')}</Text> : null}
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
        {bill.items.length === 0 ? <Text style={styles.itemMeta}>{t('billDetail.noItems')}</Text> : null}

        <View style={styles.actions}>
          <Button title={t('spending.deleteBillTitle')} onPress={handleDelete} variant="text" fullWidth />
        </View>
      </ScrollView>
    </ResponsiveContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  store: { ...typography.h1, color: colors.text },
  meta: { ...typography.body2, color: colors.textSecondary, marginTop: spacing.xs },
  total: { ...typography.h2, color: colors.primary, marginTop: spacing.md },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: spacing.lg },
  itemRow: { paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  itemMain: { flex: 1 },
  itemTop: { flexDirection: 'row', alignItems: 'center' },
  itemName: { ...typography.subtitle1, color: colors.text },
  itemTranslation: { ...typography.caption, color: colors.textMuted, fontStyle: 'italic', marginTop: 1 },
  itemMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  itemPrice: { ...typography.subtitle1, color: colors.text },
  tierRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  tierChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tierChipActive: { borderColor: colors.primary, backgroundColor: colors.surfaceVariant },
  tierChipText: { ...typography.caption, color: colors.textSecondary },
  tierChipTextActive: { color: colors.primary, fontWeight: '700' },
  tierHint: { ...typography.caption, color: colors.textMuted, marginLeft: spacing.xs },
  actions: { marginTop: spacing.xl },
});
