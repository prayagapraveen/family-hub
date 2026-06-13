import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  addTrackedMember,
  updateMember,
  removeMember,
  selectFamilyId,
  selectMemberById,
} from '../../store/slices/familySlice';
import type { FamilyStackParamList } from '../../navigation/types';
import { MEMBER_COLORS, MAX_NAME_LENGTH } from '../../utils/constants';
import { Relationship } from '../../types/family';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { EmojiPicker } from '../../components/EmojiPicker';
import MemberAvatar from '../../components/MemberAvatar';
import { RELATIONSHIP_DEFAULT_EMOJI } from '../../utils/defaultEmojis';
import { confirmDestructive } from '../../utils/confirm';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

const RELATIONSHIPS: { labelKey: string; value: Relationship }[] = [
  { labelKey: 'member.relSpouse', value: Relationship.SPOUSE },
  { labelKey: 'member.relChild', value: Relationship.CHILD },
  { labelKey: 'member.relParent', value: Relationship.PARENT },
  { labelKey: 'member.relOther', value: Relationship.OTHER },
];

type EditRoute = RouteProp<FamilyStackParamList, 'EditFamilyMember'>;

export default function AddFamilyMemberScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute<EditRoute>();
  const memberId = (route.params as { memberId?: string } | undefined)?.memberId ?? null;
  const isEdit = !!memberId;

  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.uid);
  const familyId = useAppSelector(selectFamilyId);
  const isLoading = useAppSelector((state) => state.family.isLoading);
  const existing = useAppSelector((state) =>
    memberId ? selectMemberById(state, memberId) : undefined,
  );
  const isAccountHolder = !!existing?.uid;

  const initialRelationship: Relationship =
    (existing?.relationship as Relationship) || Relationship.SPOUSE;

  const [name, setName] = useState(existing?.name ?? '');
  const [relationship, setRelationship] = useState<Relationship>(initialRelationship);
  const [avatarColor, setAvatarColor] = useState<string>(existing?.avatarColor ?? MEMBER_COLORS[0]);
  const [emoji, setEmoji] = useState<string>(
    existing?.emoji || RELATIONSHIP_DEFAULT_EMOJI[initialRelationship],
  );
  const [emojiTouched, setEmojiTouched] = useState(!!existing?.emoji);
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  // If the user lands here via Edit and the member loads asynchronously, sync.
  useEffect(() => {
    if (isEdit && existing) {
      setName(existing.name);
      setRelationship((existing.relationship as Relationship) || Relationship.SPOUSE);
      setAvatarColor(existing.avatarColor || MEMBER_COLORS[0]);
      if (existing.emoji) {
        setEmoji(existing.emoji);
        setEmojiTouched(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id]);

  const handleRelationshipChange = (next: Relationship) => {
    setRelationship(next);
    if (!emojiTouched) {
      setEmoji(RELATIONSHIP_DEFAULT_EMOJI[next]);
    }
  };

  const handleEmojiChange = (next: string) => {
    setEmoji(next);
    setEmojiTouched(true);
  };

  const handleSave = async () => {
    const newErrors: Record<string, string | null> = {};
    if (!name.trim()) newErrors.name = t('auth.nameRequired');
    else if (name.length > MAX_NAME_LENGTH) newErrors.name = t('auth.nameMax', { count: MAX_NAME_LENGTH });
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    if (!userId || !familyId) return;

    if (isEdit && memberId) {
      await dispatch(
        updateMember({
          familyId,
          memberId,
          byUid: userId,
          data: {
            name: name.trim(),
            relationship,
            avatarColor,
            emoji,
          },
        }),
      );
    } else {
      await dispatch(
        addTrackedMember({
          familyId,
          byUid: userId,
          data: {
            name: name.trim(),
            relationship,
            avatarColor,
            emoji,
          },
        }),
      );
    }
    navigation.goBack();
  };

  const handleRemove = () => {
    if (!isEdit || !memberId || !familyId || !existing) return;
    confirmDestructive(
      t('member.removeTitle'),
      t('member.removeMsg', { name: existing.name }),
      async () => {
        await dispatch(removeMember({ familyId, memberId }));
        navigation.goBack();
      },
      t('member.removeMember'),
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ResponsiveContainer>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <TextInput
            label={t('auth.name')}
            value={name}
            onChangeText={setName}
            error={errors.name}
            maxLength={MAX_NAME_LENGTH}
            autoCapitalize="words"
            placeholder={t('member.namePlaceholder')}
            returnKeyType="next"
          />

          <Text style={styles.fieldLabel}>{t('member.relationship')}</Text>
          <View style={styles.relationshipRow}>
            {RELATIONSHIPS.map((rel) => {
              const active = relationship === rel.value;
              const label = t(rel.labelKey);
              return (
                <Pressable
                  key={rel.value}
                  onPress={() => handleRelationshipChange(rel.value)}
                  accessibilityLabel={label}
                  accessibilityRole="button"
                  accessibilityState={active ? { selected: true } : {}}
                  style={({ hovered }: { hovered?: boolean }) => [
                    styles.relButton,
                    active && styles.relButtonActive,
                    hovered && !active && styles.relButtonHover,
                  ]}
                >
                  <Text style={[styles.relText, active && styles.relTextActive]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.previewRow}>
            <Text style={styles.fieldLabel}>{t('member.avatarPreview')}</Text>
            <MemberAvatar name={name || '?'} color={avatarColor} emoji={emoji} size="large" />
          </View>

          <Text style={styles.fieldLabel}>{t('member.emoji')}</Text>
          <View style={styles.emojiWrap}>
            <EmojiPicker value={emoji} onChange={handleEmojiChange} />
          </View>

          <Text style={styles.fieldLabel}>{t('member.avatarColor')}</Text>
          <View style={styles.colorGrid}>
            {MEMBER_COLORS.map((color) => {
              const active = avatarColor === color;
              return (
                <Pressable
                  key={color}
                  onPress={() => setAvatarColor(color)}
                  accessibilityLabel={`Color ${color}`}
                  accessibilityRole="button"
                  accessibilityState={active ? { selected: true } : {}}
                  style={({ hovered }: { hovered?: boolean }) => [
                    styles.colorCircle,
                    { backgroundColor: color },
                    active && styles.colorSelected,
                    hovered && styles.colorHover,
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.saveSection}>
            <Button
              title={isEdit ? t('member.saveChanges') : t('member.addMember')}
              onPress={handleSave}
              loading={isLoading}
              disabled={isLoading}
              fullWidth
            />
          </View>

          {isEdit && !isAccountHolder ? (
            <View style={styles.removeSection}>
              <Button title={t('member.removeMember')} onPress={handleRemove} variant="outline" fullWidth />
            </View>
          ) : null}
        </ScrollView>
      </ResponsiveContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  fieldLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.sm, marginTop: spacing.xs },
  relationshipRow: { flexDirection: 'row', marginBottom: spacing.lg, gap: spacing.xs },
  relButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    minHeight: 40,
    justifyContent: 'center',
  },
  relButtonHover: { backgroundColor: colors.surfaceHover, borderColor: colors.borderStrong },
  relButtonActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  relText: { ...typography.subtitle2, color: colors.textSecondary },
  relTextActive: { color: colors.primary },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.lg, gap: spacing.sm },
  colorCircle: { width: 40, height: 40, borderRadius: borderRadius.full },
  colorHover: { transform: [{ scale: 1.08 }] },
  colorSelected: { borderWidth: 3, borderColor: colors.text },
  previewRow: { alignItems: 'center', marginBottom: spacing.lg },
  emojiWrap: { marginBottom: spacing.lg },
  saveSection: { marginTop: spacing.md },
  removeSection: { marginTop: spacing.lg },
});
