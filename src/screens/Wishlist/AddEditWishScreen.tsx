import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput as RNTextInput, Platform, KeyboardAvoidingView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { WishlistStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId, selectMembers } from '../../store/slices/familySlice';
import { selectWishes, addWish, updateWish, deleteWish } from '../../store/slices/wishSlice';
import {
  WISH_CATEGORIES,
  MEAL_TYPES,
  WISH_PRIORITIES,
  CATEGORY_EMOJI,
  type WishCategory,
  type MealType,
  type WishPriority,
} from '../../types/wish';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import MemberAvatar from '../../components/MemberAvatar';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { confirmDestructive } from '../../utils/confirm';
import { ATTENDEE_ALL } from '../../utils/constants';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Rt = RouteProp<WishlistStackParamList, 'AddEditWish'>;

const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress} accessibilityRole="button" accessibilityState={active ? { selected: true } : {}}>
    <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
  </Pressable>
);

export default function AddEditWishScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute<Rt>();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((s) => s.auth.user?.uid);
  const members = useAppSelector(selectMembers);
  const wishes = useAppSelector(selectWishes);

  const wishId = route.params?.wishId;
  const existing = useMemo(() => wishes.find((w) => w.id === wishId), [wishes, wishId]);
  const isEdit = Boolean(existing);
  const myMemberId = members.find((m) => m.uid && m.uid === currentUid)?.id ?? ATTENDEE_ALL;

  const [memberId, setMemberId] = useState(existing?.memberId ?? myMemberId);
  const [category, setCategory] = useState<WishCategory>(existing?.category ?? 'general');
  const [mealType, setMealType] = useState<MealType | null>(existing?.mealType ?? null);
  const [wishText, setWishText] = useState(existing?.wish ?? '');
  const [priority, setPriority] = useState<WishPriority | null>(existing?.priority ?? null);
  const [dateNeeded, setDateNeeded] = useState(existing?.dateNeeded ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [link, setLink] = useState(existing?.link ?? '');
  const [showMore, setShowMore] = useState(Boolean(existing?.priority || existing?.dateNeeded || existing?.notes || existing?.link));
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!familyId || !currentUid) return;
    if (!wishText.trim()) return setError(t('wishlist.wishRequired'));
    const input = {
      memberId,
      category,
      mealType: category === 'meals' ? mealType : null,
      wish: wishText.trim(),
      priority,
      dateNeeded: dateNeeded.trim() || null,
      notes: notes.trim() || null,
      link: link.trim() || null,
    };
    if (isEdit && existing) dispatch(updateWish({ familyId, wishId: existing.id, data: input, byUid: currentUid }));
    else dispatch(addWish({ familyId, byUid: currentUid, input }));
    navigation.goBack();
  };

  const remove = () => {
    if (!familyId || !existing) return;
    confirmDestructive(t('wishlist.deleteTitle'), t('wishlist.deleteMsg', { wish: existing.wish }), () => {
      dispatch(deleteWish({ familyId, wishId: existing.id }));
      navigation.goBack();
    }, t('common.delete'));
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ResponsiveContainer>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>{t('wishlist.person')}</Text>
          <View style={styles.chipWrap}>
            <Chip label={t('event.everyone')} active={memberId === ATTENDEE_ALL} onPress={() => setMemberId(ATTENDEE_ALL)} />
            {members.map((m) => (
              <Pressable key={m.id} style={[styles.memberChip, memberId === m.id && styles.chipActive]} onPress={() => setMemberId(m.id)}>
                <MemberAvatar name={m.name} color={m.avatarColor} emoji={m.emoji} size="small" />
                <Text style={[styles.chipText, memberId === m.id && styles.chipTextActive]}>{m.name}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>{t('wishlist.category')}</Text>
          <View style={styles.chipWrap}>
            {WISH_CATEGORIES.map((c) => <Chip key={c} label={`${CATEGORY_EMOJI[c]} ${t(`wishlist.cat_${c}`)}`} active={category === c} onPress={() => setCategory(c)} />)}
          </View>

          {category === 'meals' ? (
            <>
              <Text style={styles.label}>{t('wishlist.mealType')}</Text>
              <View style={styles.chipWrap}>
                {MEAL_TYPES.map((m) => <Chip key={m} label={t(`wishlist.meal_${m}`)} active={mealType === m} onPress={() => setMealType(mealType === m ? null : m)} />)}
              </View>
            </>
          ) : null}

          <TextInput label={t('wishlist.wish')} value={wishText} onChangeText={setWishText} error={error} maxLength={120} autoFocus placeholder={t('wishlist.wishPlaceholder')} />

          <Pressable onPress={() => setShowMore((v) => !v)} style={styles.moreToggle} accessibilityRole="button">
            <Text style={styles.moreText}>{showMore ? '▾' : '▸'} {t('wishlist.more')}</Text>
          </Pressable>

          {showMore ? (
            <>
              <Text style={styles.label}>{t('wishlist.priority')}</Text>
              <View style={styles.chipWrap}>
                <Chip label={t('wishlist.priorityNone')} active={priority === null} onPress={() => setPriority(null)} />
                {WISH_PRIORITIES.map((p) => <Chip key={p} label={t(`wishlist.priority_${p}`)} active={priority === p} onPress={() => setPriority(p)} />)}
              </View>

              <Text style={styles.label}>{t('wishlist.dateNeeded')}</Text>
              <RNTextInput style={styles.input} value={dateNeeded} onChangeText={setDateNeeded} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textDisabled} {...(Platform.OS === 'web' ? ({ type: 'date' } as object) : {})} />

              <Text style={styles.label}>{t('wishlist.linkLabel')}</Text>
              <RNTextInput style={styles.input} value={link} onChangeText={setLink} placeholder={t('wishlist.linkPlaceholder')} placeholderTextColor={colors.textDisabled} autoCapitalize="none" />

              <TextInput label={t('event.notesOptional')} value={notes} onChangeText={setNotes} multiline numberOfLines={3} />
            </>
          ) : null}

          <View style={styles.saveRow}>
            <Button title={isEdit ? t('common.save') : t('wishlist.addWish')} onPress={save} fullWidth />
          </View>
          {isEdit ? (
            <View style={styles.removeRow}>
              <Button title={t('wishlist.deleteWish')} onPress={remove} variant="outline" fullWidth />
            </View>
          ) : null}
        </ScrollView>
      </ResponsiveContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  label: { ...typography.label, color: colors.textSecondary, marginTop: spacing.md, marginBottom: spacing.xs },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  memberChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 4, paddingRight: spacing.md, paddingVertical: 4, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  chipActive: { backgroundColor: colors.primary },
  chipText: { ...typography.subtitle2, color: colors.textSecondary },
  chipTextActive: { color: colors.textOnPrimary },
  input: { ...typography.body1, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, paddingVertical: 12, color: colors.text, backgroundColor: colors.surface, minHeight: 44, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  moreToggle: { marginTop: spacing.md, paddingVertical: spacing.xs },
  moreText: { ...typography.subtitle2, color: colors.primary },
  saveRow: { marginTop: spacing.lg },
  removeRow: { marginTop: spacing.sm },
});
