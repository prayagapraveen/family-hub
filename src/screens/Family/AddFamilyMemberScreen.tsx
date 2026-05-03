import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { addFamilyMember } from '../../store/slices/familySlice';
import { validateEmail } from '../../utils/validation';
import { MEMBER_COLORS, MAX_NAME_LENGTH } from '../../utils/constants';
import { Relationship } from '../../types/family';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { EmojiPicker } from '../../components/EmojiPicker';
import MemberAvatar from '../../components/MemberAvatar';
import { RELATIONSHIP_DEFAULT_EMOJI } from '../../utils/defaultEmojis';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

const RELATIONSHIPS: { label: string; value: Relationship }[] = [
  { label: 'Spouse', value: Relationship.SPOUSE },
  { label: 'Child', value: Relationship.CHILD },
  { label: 'Parent', value: Relationship.PARENT },
  { label: 'Other', value: Relationship.OTHER },
];

export default function AddFamilyMemberScreen() {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.uid);
  const isLoading = useAppSelector((state) => state.family.isLoading);

  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState<Relationship>(Relationship.SPOUSE);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarColor, setAvatarColor] = useState(MEMBER_COLORS[0]);
  const [emoji, setEmoji] = useState<string>(RELATIONSHIP_DEFAULT_EMOJI[Relationship.SPOUSE]);
  const [emojiTouched, setEmojiTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | null>>({});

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
    if (!name.trim()) newErrors.name = 'Name is required';
    else if (name.length > MAX_NAME_LENGTH) newErrors.name = `Max ${MAX_NAME_LENGTH} characters`;
    if (email.trim()) {
      const emailErr = validateEmail(email);
      if (emailErr) newErrors.email = emailErr;
    }
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    if (!userId) return;

    await dispatch(
      addFamilyMember({
        userId,
        data: {
          name: name.trim(),
          relationship,
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          avatarColor,
          emoji,
        },
      }),
    );
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ResponsiveContainer>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <TextInput
            label="Name"
            value={name}
            onChangeText={setName}
            error={errors.name}
            maxLength={MAX_NAME_LENGTH}
            autoCapitalize="words"
            placeholder="Their name"
            returnKeyType="next"
          />

          <Text style={styles.fieldLabel}>Relationship</Text>
          <View style={styles.relationshipRow}>
            {RELATIONSHIPS.map((rel) => {
              const active = relationship === rel.value;
              return (
                <Pressable
                  key={rel.value}
                  onPress={() => handleRelationshipChange(rel.value)}
                  accessibilityLabel={rel.label}
                  accessibilityRole="button"
                  accessibilityState={active ? { selected: true } : {}}
                  style={({ hovered }: { hovered?: boolean }) => [
                    styles.relButton,
                    active && styles.relButtonActive,
                    hovered && !active && styles.relButtonHover,
                  ]}
                >
                  <Text style={[styles.relText, active && styles.relTextActive]}>{rel.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.previewRow}>
            <Text style={styles.fieldLabel}>Avatar preview</Text>
            <MemberAvatar name={name || '?'} color={avatarColor} emoji={emoji} size="large" />
          </View>

          <Text style={styles.fieldLabel}>Emoji</Text>
          <View style={styles.emojiWrap}>
            <EmojiPicker value={emoji} onChange={handleEmojiChange} />
          </View>

          <TextInput
            label="Email (optional)"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="them@example.com"
            returnKeyType="next"
          />

          <TextInput
            label="Phone (optional)"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="(555) 555-5555"
            returnKeyType="done"
          />

          <Text style={styles.fieldLabel}>Avatar color</Text>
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
              title="Add member"
              onPress={handleSave}
              loading={isLoading}
              disabled={isLoading}
              fullWidth
            />
          </View>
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
});
