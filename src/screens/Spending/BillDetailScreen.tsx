import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { SpendingStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectBillById, deleteBill } from '../../store/slices/billSlice';
import { selectFamilyId } from '../../store/slices/familySlice';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import Button from '../../components/common/Button';
import LoadingIndicator from '../../components/LoadingIndicator';
import { confirmDestructive } from '../../utils/confirm';
import { translateItemName } from '../../utils/billDictionary';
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
  const bill = useAppSelector((s) => selectBillById(s, route.params.billId));
  const translateItems = useAppSelector((s) => s.settings.translateBillItems);
  const lang = i18n.language as Language;

  if (!bill) return <LoadingIndicator message={t('common.loading')} />;
  const ccy = bill.currency || 'CHF';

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
          return (
            <View key={i} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{it.name}</Text>
                {translation ? <Text style={styles.itemTranslation}>{translation.text}</Text> : null}
                {qtyLabel(it.quantity, it.unit) ? <Text style={styles.itemMeta}>{qtyLabel(it.quantity, it.unit)}</Text> : null}
              </View>
              <Text style={styles.itemPrice}>{money(it.price, ccy)}</Text>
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
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  itemName: { ...typography.subtitle1, color: colors.text },
  itemTranslation: { ...typography.caption, color: colors.textMuted, fontStyle: 'italic', marginTop: 1 },
  itemMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  itemPrice: { ...typography.subtitle1, color: colors.text },
  actions: { marginTop: spacing.xl },
});
