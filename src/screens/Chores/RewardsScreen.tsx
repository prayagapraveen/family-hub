import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput as RNTextInput, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId, selectMembers } from '../../store/slices/familySlice';
import {
  selectRewards,
  selectChoreCompletions,
  selectRewardRedemptions,
  addReward,
  removeReward,
  redeemReward,
} from '../../store/slices/choreSlice';
import type { Reward } from '../../types/chore';
import { spendableBalance } from '../../utils/leaderboard';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { confirmDestructive } from '../../utils/confirm';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

export default function RewardsScreen() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((s) => s.auth.user?.uid);
  const members = useAppSelector(selectMembers);
  const rewards = useAppSelector(selectRewards);
  const completions = useAppSelector(selectChoreCompletions);
  const redemptions = useAppSelector(selectRewardRedemptions);

  const myMemberId = useMemo(() => members.find((m) => m.uid && m.uid === currentUid)?.id ?? null, [members, currentUid]);
  const balance = myMemberId ? spendableBalance(completions, redemptions, myMemberId) : 0;

  const [name, setName] = useState('');
  const [cost, setCost] = useState('');

  if (!familyId || !currentUid) {
    return <View style={styles.container}><Text style={styles.muted}>{t('common.loading')}</Text></View>;
  }

  const add = () => {
    const c = Number(cost.trim());
    if (!name.trim() || Number.isNaN(c) || c <= 0) return;
    dispatch(addReward({ familyId, name: name.trim(), cost: Math.round(c), byUid: currentUid }));
    setName('');
    setCost('');
  };

  const redeem = (reward: Reward) => {
    if (!myMemberId) return;
    if (balance < reward.cost) return;
    confirmDestructive(
      t('chores.redeemTitle'),
      t('chores.redeemMsg', { name: reward.name, cost: reward.cost }),
      () => dispatch(redeemReward({ familyId, reward, memberId: myMemberId, byUid: currentUid })),
      t('chores.redeem'),
    );
  };

  const remove = (reward: Reward) =>
    confirmDestructive(t('chores.removeRewardTitle'), t('chores.removeRewardMsg', { name: reward.name }),
      () => dispatch(removeReward({ familyId, rewardId: reward.id, byUid: currentUid })), t('common.delete'));

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={620}>
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>{t('chores.yourBalance')}</Text>
          <Text style={styles.balanceValue}>{balance} {t('chores.pts')}</Text>
        </View>

        <FlatList
          data={rewards}
          keyExtractor={(r) => r.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.muted}>{t('chores.noRewards')}</Text>}
          renderItem={({ item }) => {
            const affordable = balance >= item.cost;
            return (
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rewardName}>{item.name}</Text>
                  <Text style={styles.rewardCost}>{item.cost} {t('chores.pts')}</Text>
                </View>
                <Pressable
                  style={[styles.redeemBtn, !affordable && styles.redeemDisabled]}
                  onPress={() => redeem(item)}
                  disabled={!affordable}
                  accessibilityRole="button"
                >
                  <Text style={[styles.redeemText, !affordable && styles.redeemTextDisabled]}>{t('chores.redeem')}</Text>
                </Pressable>
                <Pressable style={styles.removeBtn} onPress={() => remove(item)} accessibilityLabel={t('common.delete')}>
                  <Text style={styles.removeText}>✕</Text>
                </Pressable>
              </View>
            );
          }}
          ListFooterComponent={
            <View style={styles.addCard}>
              <Text style={styles.addTitle}>{t('chores.addReward')}</Text>
              <View style={styles.addRow}>
                <RNTextInput style={[styles.input, { flex: 1 }]} value={name} onChangeText={setName} placeholder={t('chores.rewardNamePlaceholder')} placeholderTextColor={colors.textDisabled} maxLength={40} />
                <RNTextInput style={[styles.input, styles.costInput]} value={cost} onChangeText={setCost} placeholder={t('chores.cost')} placeholderTextColor={colors.textDisabled} keyboardType="numeric" />
              </View>
              <Button title={t('chores.addReward')} onPress={add} disabled={!name.trim() || !cost.trim()} fullWidth />
            </View>
          }
        />
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  muted: { ...typography.body1, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.lg },
  balanceCard: { margin: spacing.lg, padding: spacing.lg, borderRadius: borderRadius.lg, backgroundColor: colors.primarySoft, alignItems: 'center' },
  balanceLabel: { ...typography.subtitle2, color: colors.primary },
  balanceValue: { ...typography.h1, color: colors.primary, fontWeight: '800' },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.xs, ...shadows.xs },
  rewardName: { ...typography.subtitle1, color: colors.text },
  rewardCost: { ...typography.caption, color: colors.textSecondary, marginTop: 1 },
  redeemBtn: { paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: borderRadius.md, backgroundColor: colors.primary },
  redeemDisabled: { backgroundColor: colors.surfaceVariant },
  redeemText: { ...typography.subtitle2, color: colors.textOnPrimary, fontWeight: '700' },
  redeemTextDisabled: { color: colors.textMuted },
  removeBtn: { padding: spacing.sm, marginLeft: spacing.xs },
  removeText: { ...typography.subtitle2, color: colors.textMuted },
  addCard: { marginTop: spacing.lg, padding: spacing.md, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  addTitle: { ...typography.subtitle1, color: colors.text, marginBottom: spacing.sm },
  addRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  input: { ...typography.body1, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, paddingVertical: 10, color: colors.text, backgroundColor: colors.surface, minHeight: 44, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  costInput: { width: 90, textAlign: 'center' },
});
