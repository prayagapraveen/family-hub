import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, ScrollView, Modal } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { ChoresStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId, selectMembers, selectMemberNameMap } from '../../store/slices/familySlice';
import { selectChores, addChore, logCompletion } from '../../store/slices/choreSlice';
import type { Chore } from '../../types/chore';
import { CHORE_CATALOG } from '../../utils/choreCatalog';
import { calcPoints } from '../../utils/chorePoints';
import MemberAvatar from '../../components/MemberAvatar';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type Nav = NativeStackNavigationProp<ChoresStackParamList, 'ChoresMain'>;

const CATEGORY_EMOJI: Record<string, string> = { cleaning: '🧽', cooking: '🍳', errands: '🛍️', mental: '🧠' };

export default function ChoreBoardScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((s) => s.auth.user?.uid);
  const chores = useAppSelector(selectChores);
  const members = useAppSelector(selectMembers);
  const nameMap = useAppSelector(selectMemberNameMap);

  const [doerFor, setDoerFor] = useState<Chore | null>(null);

  const myMemberId = useMemo(
    () => members.find((m) => m.uid && m.uid === currentUid)?.id ?? null,
    [members, currentUid],
  );

  const sorted = useMemo(
    () => [...chores].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name)),
    [chores],
  );

  if (!familyId || !currentUid) {
    return (
      <View style={styles.container}>
        <Text style={styles.muted}>{t('common.loading')}</Text>
      </View>
    );
  }

  const completeWith = (chore: Chore, memberId: string) => {
    dispatch(logCompletion({ familyId, chore, memberId, byUid: currentUid, nowIso: new Date().toISOString() }));
    setDoerFor(null);
  };

  const onDone = (chore: Chore) => {
    // Default to the assignee, else me; otherwise ask who did it.
    const fallback = chore.assigneeMemberId ?? myMemberId;
    if (members.length <= 1 && fallback) return completeWith(chore, fallback);
    setDoerFor(chore);
  };

  const seedCatalog = () => {
    for (const c of CHORE_CATALOG) {
      dispatch(
        addChore({
          familyId,
          byUid: currentUid,
          input: {
            name: t(c.nameKey, { defaultValue: c.name }),
            category: c.category,
            taskType: c.taskType,
            effort: c.effort,
            painLevel: c.painLevel,
            frequency: c.frequency,
          },
        }),
      );
    }
  };

  const renderItem = ({ item }: { item: Chore }) => {
    const owner = item.assigneeMemberId ? nameMap[item.assigneeMemberId] : null;
    return (
      <View style={styles.row}>
        <Text style={styles.catEmoji}>{CATEGORY_EMOJI[item.category] ?? '•'}</Text>
        <View style={styles.rowBody}>
          <Text style={styles.choreName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.choreMeta}>
            {t(`chores.category_${item.category}`)} · {owner ? t('chores.ownedBy', { name: owner }) : t('chores.unassigned')}
          </Text>
        </View>
        <View style={styles.pointsPill}><Text style={styles.pointsText}>{item.points}</Text></View>
        <Pressable style={styles.doneBtn} onPress={() => onDone(item)} accessibilityRole="button" accessibilityLabel={t('chores.markDone')}>
          <Text style={styles.doneText}>✓</Text>
        </Pressable>
        <Pressable style={styles.editBtn} onPress={() => navigation.navigate('AddEditChore', { choreId: item.id })} accessibilityLabel={t('common.edit')}>
          <Text style={styles.editText}>✎</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={760}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.linkRow}>
          <Pressable style={styles.linkChip} onPress={() => navigation.navigate('Leaderboard')}><Text style={styles.linkChipText}>🏆 {t('chores.leaderboard')}</Text></Pressable>
          <Pressable style={styles.linkChip} onPress={() => navigation.navigate('Fairness')}><Text style={styles.linkChipText}>⚖️ {t('chores.fairness')}</Text></Pressable>
          <Pressable style={styles.linkChip} onPress={() => navigation.navigate('Rewards')}><Text style={styles.linkChipText}>🎁 {t('chores.rewards')}</Text></Pressable>
        </ScrollView>

        <FlatList
          data={sorted}
          keyExtractor={(c) => c.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🧹</Text>
              <Text style={styles.muted}>{t('chores.emptyTitle')}</Text>
              <Pressable style={styles.seedBtn} onPress={seedCatalog} accessibilityRole="button">
                <Text style={styles.seedText}>{t('chores.seedCatalog')}</Text>
              </Pressable>
            </View>
          }
        />
      </ResponsiveContainer>

      <Pressable style={styles.fab} onPress={() => navigation.navigate('AddEditChore')} accessibilityLabel={t('chores.addChore')} accessibilityRole="button">
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      {/* Who did it? */}
      <Modal visible={doerFor !== null} transparent animationType="fade" onRequestClose={() => setDoerFor(null)}>
        <Pressable style={styles.backdrop} onPress={() => setDoerFor(null)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.sheetTitle}>{t('chores.whoDidIt')}</Text>
            {members.map((m) => (
              <Pressable key={m.id} style={styles.memberRow} onPress={() => doerFor && completeWith(doerFor, m.id)}>
                <MemberAvatar name={m.name} color={m.avatarColor} emoji={m.emoji} size="small" />
                <Text style={styles.memberName}>{m.name}</Text>
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  muted: { ...typography.body1, color: colors.textSecondary },
  linkRow: { flexDirection: 'row', gap: spacing.xs, padding: spacing.md },
  linkChip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  linkChipText: { ...typography.subtitle2, color: colors.textSecondary },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 96 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.xs, ...shadows.xs },
  catEmoji: { fontSize: 18, marginRight: spacing.sm },
  rowBody: { flex: 1 },
  choreName: { ...typography.subtitle1, color: colors.text },
  choreMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 1 },
  pointsPill: { minWidth: 30, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: borderRadius.full, backgroundColor: colors.primarySoft, alignItems: 'center', marginHorizontal: spacing.xs },
  pointsText: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  doneBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: spacing.xs },
  doneText: { color: colors.textOnPrimary, fontWeight: '700' },
  editBtn: { padding: spacing.xs, marginLeft: 2 },
  editText: { ...typography.subtitle2, color: colors.textMuted },
  empty: { alignItems: 'center', paddingTop: spacing.xxl, gap: spacing.sm },
  emptyEmoji: { fontSize: 40 },
  seedBtn: { marginTop: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: borderRadius.md, backgroundColor: colors.primary },
  seedText: { ...typography.subtitle2, color: colors.textOnPrimary },
  fab: { position: 'absolute', bottom: spacing.xl, right: spacing.xl, width: 56, height: 56, borderRadius: borderRadius.full, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', ...shadows.md },
  fabText: { fontSize: 28, color: colors.textOnPrimary, lineHeight: 30, fontWeight: '300' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  sheet: { width: '100%', maxWidth: 420, backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.md },
  sheetTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  memberName: { ...typography.body1, color: colors.text },
});
