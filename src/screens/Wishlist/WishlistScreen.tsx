import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, ScrollView, Linking, KeyboardAvoidingView, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { WishlistStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId, selectMembers } from '../../store/slices/familySlice';
import { selectWishes, setWishStatus, toggleWishVote } from '../../store/slices/wishSlice';
import type { Wish, WishCategory, WishStatus, WishPriority } from '../../types/wish';
import { WISH_CATEGORIES, CATEGORY_EMOJI, STATUS_EMOJI } from '../../types/wish';
import { filterAndSortWishes, voteCount, hasVoted, type WishSort } from '../../utils/wishlist';
import { resolveAttendee } from '../../utils/attendees';
import { ATTENDEE_ALL } from '../../utils/constants';
import MemberAvatar from '../../components/MemberAvatar';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import WishForm from './WishForm';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type Nav = NativeStackNavigationProp<WishlistStackParamList, 'WishlistMain'>;
const SORTS: WishSort[] = ['added', 'priority', 'due'];
const nextStatus: Record<WishStatus, WishStatus> = { new: 'planned', planned: 'done', done: 'dropped', dropped: 'new' };

// Per-category accent colours (kept local — purely cosmetic).
const CATEGORY_COLOR: Record<WishCategory, string> = {
  vacation: '#0EA5E9',
  gift: '#EC4899',
  meals: '#F59E0B',
  weekend: '#22C55E',
  general: '#64748B',
};
const PRIORITY_COLOR: Record<WishPriority, string> = { high: '#EF4444', medium: '#F59E0B', low: '#94A3B8' };
const STATUS_COLOR: Record<WishStatus, string> = { new: '#F59E0B', planned: '#3B82F6', done: '#22C55E', dropped: '#94A3B8' };

export default function WishlistScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((s) => s.auth.user?.uid);
  const userDisplayName = useAppSelector((s) => s.auth.user?.displayName);
  const members = useAppSelector(selectMembers);
  const wishes = useAppSelector(selectWishes);

  const [mode, setMode] = useState<'add' | 'board'>('add');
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
    const accent = CATEGORY_COLOR[item.category];
    const catLabel = item.category === 'meals' && item.mealType ? t(`wishlist.meal_${item.mealType}`) : t(`wishlist.cat_${item.category}`);
    const statusColor = STATUS_COLOR[item.status];
    return (
      <View style={[styles.card, closed && styles.cardClosed]}>
        <View style={[styles.accent, { backgroundColor: accent }]} />
        <View style={styles.cardBody}>
          <View style={styles.cardTop}>
            <View style={[styles.catPill, { backgroundColor: accent + '22' }]}>
              <Text style={[styles.catPillText, { color: accent }]}>{CATEGORY_EMOJI[item.category]} {catLabel}</Text>
            </View>
            {item.priority ? <View style={[styles.prioDot, { backgroundColor: PRIORITY_COLOR[item.priority] }]} /> : null}
            <View style={{ flex: 1 }} />
            {canEdit ? (
              <Pressable onPress={() => navigation.navigate('AddEditWish', { wishId: item.id })} hitSlop={8} accessibilityLabel={t('common.edit')}>
                <Text style={styles.editText}>✎</Text>
              </Pressable>
            ) : null}
          </View>

          <Text style={[styles.wishText, closed && styles.wishClosed]} numberOfLines={3}>{item.wish}</Text>

          <View style={styles.metaRow}>
            <MemberAvatar name={person.name} color={person.color} emoji={person.emoji} size="small" />
            <Text style={styles.personName} numberOfLines={1}>{person.name}</Text>
            {item.link ? (
              <Pressable onPress={() => Linking.openURL(item.link as string).catch(() => undefined)} hitSlop={6}>
                <Text style={styles.link}>🔗</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.footer}>
            <Pressable
              style={[styles.statusPill, { backgroundColor: statusColor + '22' }]}
              onPress={() => dispatch(setWishStatus({ familyId, wishId: item.id, status: nextStatus[item.status], byUid: currentUid }))}
              accessibilityLabel={t(`wishlist.status_${item.status}`)}
            >
              <Text style={[styles.statusText, { color: statusColor }]}>{STATUS_EMOJI[item.status]} {t(`wishlist.status_${item.status}`)}</Text>
            </Pressable>
            <Pressable
              style={[styles.voteBtn, voted && styles.voteBtnOn]}
              onPress={() => dispatch(toggleWishVote({ familyId, wishId: item.id, uid: currentUid }))}
              accessibilityLabel={t('wishlist.vote')}
            >
              <Text style={[styles.voteText, voted && styles.voteTextOn]}>{voted ? '❤️' : '🤍'}{votes > 0 ? `  ${votes}` : ''}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Add / Dashboard toggle — defaults to Add for fast logging */}
      <View style={styles.modeRow}>
        {(['add', 'board'] as const).map((m) => (
          <Pressable key={m} style={[styles.modeBtn, mode === m && styles.modeActive]} onPress={() => setMode(m)} accessibilityRole="button" accessibilityState={mode === m ? { selected: true } : {}}>
            <Text style={[styles.modeText, mode === m && styles.modeTextActive]}>{m === 'add' ? `➕ ${t('wishlist.addWish')}` : `📋 ${t('wishlist.dashboard')}`}</Text>
          </Pressable>
        ))}
      </View>

      {mode === 'add' ? (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ResponsiveContainer>
            <WishForm />
          </ResponsiveContainer>
        </KeyboardAvoidingView>
      ) : (
      <ResponsiveContainer maxWidth={760}>
        {/* Category filter — the visual hero */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
          <Pressable style={[styles.catChip, categoryFilter === null && styles.catChipAllActive]} onPress={() => setCategoryFilter(null)}>
            <Text style={[styles.catChipText, categoryFilter === null && styles.catChipTextActive]}>{t('wishlist.filterAll')}</Text>
          </Pressable>
          {WISH_CATEGORIES.map((c) => {
            const active = categoryFilter === c;
            return (
              <Pressable
                key={c}
                style={[styles.catChip, active && { backgroundColor: CATEGORY_COLOR[c] }]}
                onPress={() => setCategoryFilter(active ? null : c)}
              >
                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>{CATEGORY_EMOJI[c]} {t(`wishlist.cat_${c}`)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Person filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.personRow}>
          {personChips.map((c) => (
            <Pressable key={c.id ?? 'all'} style={[styles.personChip, personFilter === c.id && styles.personChipActive]} onPress={() => setPersonFilter(c.id)}>
              <Text style={[styles.personChipText, personFilter === c.id && styles.personChipTextActive]}>{c.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Sort + show-done */}
        <View style={styles.controlRow}>
          {SORTS.map((s) => (
            <Pressable key={s} style={[styles.sortChip, sort === s && styles.sortActive]} onPress={() => setSort(s)}>
              <Text style={[styles.sortText, sort === s && styles.sortTextActive]}>{t(`wishlist.sort_${s}`)}</Text>
            </Pressable>
          ))}
          <Pressable style={[styles.sortChip, styles.showClosed, showClosed && styles.sortActive]} onPress={() => setShowClosed((v) => !v)}>
            <Text style={[styles.sortText, showClosed && styles.sortTextActive]}>{showClosed ? '☑' : '☐'} {t('wishlist.showClosed')}</Text>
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  muted: { ...typography.body1, color: colors.textSecondary },

  modeRow: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  modeBtn: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: borderRadius.md, backgroundColor: colors.surfaceVariant },
  modeActive: { backgroundColor: colors.primary },
  modeText: { ...typography.subtitle2, color: colors.textSecondary, fontWeight: '700' },
  modeTextActive: { color: colors.textOnPrimary },

  catRow: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  catChip: { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  catChipAllActive: { backgroundColor: colors.text },
  catChipText: { ...typography.subtitle2, color: colors.textSecondary, fontWeight: '600' },
  catChipTextActive: { color: '#fff' },

  personRow: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  personChip: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: borderRadius.full, borderWidth: 1, borderColor: colors.border },
  personChipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  personChipText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  personChipTextActive: { color: colors.primary },

  controlRow: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, alignItems: 'center' },
  sortChip: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: borderRadius.md, backgroundColor: colors.surfaceVariant },
  sortActive: { backgroundColor: colors.primarySoft },
  sortText: { ...typography.caption, color: colors.textSecondary },
  sortTextActive: { color: colors.primary, fontWeight: '700' },
  showClosed: { marginLeft: 'auto' },

  list: { paddingHorizontal: spacing.lg, paddingBottom: 96, paddingTop: spacing.xs, gap: spacing.sm },
  card: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', ...shadows.sm },
  cardClosed: { opacity: 0.7 },
  accent: { width: 5 },
  cardBody: { flex: 1, padding: spacing.md },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xs },
  catPill: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: borderRadius.full },
  catPillText: { ...typography.caption, fontWeight: '700' },
  prioDot: { width: 8, height: 8, borderRadius: 4 },
  editText: { ...typography.subtitle1, color: colors.textMuted },
  wishText: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  wishClosed: { color: colors.textMuted, textDecorationLine: 'line-through' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm },
  personName: { ...typography.caption, color: colors.textSecondary, flexShrink: 1 },
  link: { ...typography.caption, marginLeft: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusPill: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: borderRadius.full },
  statusText: { ...typography.caption, fontWeight: '700' },
  voteBtn: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  voteBtnOn: { backgroundColor: '#FCE7F3' },
  voteText: { ...typography.caption, color: colors.textSecondary, fontWeight: '700' },
  voteTextOn: { color: '#DB2777' },

  empty: { alignItems: 'center', paddingTop: spacing.xxl, gap: spacing.sm },
  emptyEmoji: { fontSize: 44 },
});
