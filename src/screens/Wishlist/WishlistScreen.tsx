import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, ScrollView, Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { WishlistStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId, selectMembers } from '../../store/slices/familySlice';
import { selectWishes, setWishStatus, toggleWishVote } from '../../store/slices/wishSlice';
import type { Wish, WishCategory, WishStatus } from '../../types/wish';
import { WISH_CATEGORIES, WISH_STATUSES, CATEGORY_EMOJI, STATUS_EMOJI } from '../../types/wish';
import { filterAndSortWishes, voteCount, hasVoted, type WishSort } from '../../utils/wishlist';
import { resolveAttendee } from '../../utils/attendees';
import { ATTENDEE_ALL } from '../../utils/constants';
import MemberAvatar from '../../components/MemberAvatar';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type Nav = NativeStackNavigationProp<WishlistStackParamList, 'WishlistMain'>;
const SORTS: WishSort[] = ['added', 'priority', 'due'];
const nextStatus: Record<WishStatus, WishStatus> = { new: 'planned', planned: 'done', done: 'dropped', dropped: 'new' };

export default function WishlistScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((s) => s.auth.user?.uid);
  const userDisplayName = useAppSelector((s) => s.auth.user?.displayName);
  const members = useAppSelector(selectMembers);
  const wishes = useAppSelector(selectWishes);

  const [personFilter, setPersonFilter] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<WishCategory | null>(null);
  const [sort, setSort] = useState<WishSort>('added');
  const [showClosed, setShowClosed] = useState(false);

  const visible = useMemo(
    () => filterAndSortWishes(wishes, { memberId: personFilter, category: categoryFilter, hideClosed: !showClosed }, sort),
    [wishes, personFilter, categoryFilter, showClosed, sort],
  );

  if (!familyId || !currentUid) {
    return <View style={styles.container}><Text style={styles.muted}>{t('common.loading')}</Text></View>;
  }

  const personChips = [
    { id: null as string | null, label: t('wishlist.filterAll') },
    { id: ATTENDEE_ALL, label: t('event.everyone') },
    ...members.map((m) => ({ id: m.id, label: m.name })),
  ];

  const renderItem = ({ item }: { item: Wish }) => {
    const person = resolveAttendee(item.memberId, members, userDisplayName);
    const votes = voteCount(item);
    const voted = hasVoted(item, currentUid);
    const canEdit = item.createdBy === currentUid;
    const closed = item.status === 'done' || item.status === 'dropped';
    return (
      <View style={styles.row}>
        <View style={styles.rowTop}>
          <Text style={styles.catEmoji}>{CATEGORY_EMOJI[item.category]}</Text>
          <Text style={[styles.wishText, closed && styles.wishClosed]} numberOfLines={2}>{item.wish}</Text>
          {canEdit ? (
            <Pressable onPress={() => navigation.navigate('AddEditWish', { wishId: item.id })} hitSlop={8} accessibilityLabel={t('common.edit')}>
              <Text style={styles.editText}>✎</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.metaRow}>
          {person.emoji ? <Text style={styles.personEmoji}>{person.emoji}</Text> : <View style={[styles.personDot, { backgroundColor: person.color }]} />}
          <Text style={styles.personName}>{person.name}</Text>
          {item.priority ? <Text style={styles.priority}>· {t(`wishlist.priority_${item.priority}`)}</Text> : null}
          {item.link ? (
            <Pressable onPress={() => Linking.openURL(item.link as string).catch(() => undefined)} hitSlop={6}>
              <Text style={styles.link}> · 🔗</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.actionRow}>
          <Pressable
            style={styles.statusChip}
            onPress={() => dispatch(setWishStatus({ familyId, wishId: item.id, status: nextStatus[item.status], byUid: currentUid }))}
            accessibilityLabel={t(`wishlist.status_${item.status}`)}
          >
            <Text style={styles.statusText}>{STATUS_EMOJI[item.status]} {t(`wishlist.status_${item.status}`)}</Text>
          </Pressable>
          <Pressable
            style={[styles.voteBtn, voted && styles.voteBtnOn]}
            onPress={() => dispatch(toggleWishVote({ familyId, wishId: item.id, uid: currentUid }))}
            accessibilityLabel={t('wishlist.vote')}
          >
            <Text style={[styles.voteText, voted && styles.voteTextOn]}>{voted ? '❤️' : '🤍'} {votes}</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={760}>
        {/* Person filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {personChips.map((c) => (
            <Pressable key={c.id ?? 'all'} style={[styles.chip, personFilter === c.id && styles.chipActive]} onPress={() => setPersonFilter(c.id)}>
              <Text style={[styles.chipText, personFilter === c.id && styles.chipTextActive]}>{c.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {/* Category filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <Pressable style={[styles.chip, categoryFilter === null && styles.chipActive]} onPress={() => setCategoryFilter(null)}>
            <Text style={[styles.chipText, categoryFilter === null && styles.chipTextActive]}>{t('wishlist.filterAll')}</Text>
          </Pressable>
          {WISH_CATEGORIES.map((c) => (
            <Pressable key={c} style={[styles.chip, categoryFilter === c && styles.chipActive]} onPress={() => setCategoryFilter(categoryFilter === c ? null : c)}>
              <Text style={[styles.chipText, categoryFilter === c && styles.chipTextActive]}>{CATEGORY_EMOJI[c]} {t(`wishlist.cat_${c}`)}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {/* Sort + show-closed */}
        <View style={styles.controlRow}>
          {SORTS.map((s) => (
            <Pressable key={s} style={[styles.sortChip, sort === s && styles.sortActive]} onPress={() => setSort(s)}>
              <Text style={[styles.sortText, sort === s && styles.sortTextActive]}>{t(`wishlist.sort_${s}`)}</Text>
            </Pressable>
          ))}
          <Pressable style={[styles.sortChip, showClosed && styles.sortActive, styles.showClosed]} onPress={() => setShowClosed((v) => !v)}>
            <Text style={[styles.sortText, showClosed && styles.sortTextActive]}>{t('wishlist.showClosed')}</Text>
          </Pressable>
        </View>

        <FlatList
          data={visible}
          keyExtractor={(w) => w.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>⭐</Text>
              <Text style={styles.muted}>{t('wishlist.empty')}</Text>
            </View>
          }
        />
      </ResponsiveContainer>

      <Pressable style={styles.fab} onPress={() => navigation.navigate('AddEditWish')} accessibilityLabel={t('wishlist.addWish')} accessibilityRole="button">
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  muted: { ...typography.body1, color: colors.textSecondary },
  chipRow: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  chipActive: { backgroundColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: colors.textOnPrimary },
  controlRow: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, alignItems: 'center' },
  sortChip: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border },
  sortActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  sortText: { ...typography.caption, color: colors.textSecondary },
  sortTextActive: { color: colors.primary, fontWeight: '700' },
  showClosed: { marginLeft: 'auto' },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 96, paddingTop: spacing.xs },
  row: { backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.xs, ...shadows.xs },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  catEmoji: { fontSize: 18 },
  wishText: { ...typography.subtitle1, color: colors.text, flex: 1 },
  wishClosed: { color: colors.textMuted, textDecorationLine: 'line-through' },
  editText: { ...typography.subtitle2, color: colors.textMuted },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs },
  personEmoji: { fontSize: 14 },
  personDot: { width: 10, height: 10, borderRadius: 5 },
  personName: { ...typography.caption, color: colors.textSecondary },
  priority: { ...typography.caption, color: colors.textSecondary },
  link: { ...typography.caption, color: colors.primary },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  statusChip: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  statusText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  voteBtn: { paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  voteBtnOn: { backgroundColor: colors.primarySoft },
  voteText: { ...typography.caption, color: colors.textSecondary, fontWeight: '700' },
  voteTextOn: { color: colors.primary },
  empty: { alignItems: 'center', paddingTop: spacing.xxl, gap: spacing.sm },
  emptyEmoji: { fontSize: 40 },
  fab: { position: 'absolute', bottom: spacing.xl, right: spacing.xl, width: 56, height: 56, borderRadius: borderRadius.full, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', ...shadows.md },
  fabText: { fontSize: 28, color: colors.textOnPrimary, lineHeight: 30, fontWeight: '300' },
});
