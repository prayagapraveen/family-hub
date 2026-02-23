import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { addFamilyMember } from '../../store/slices/familySlice';
import { validateEmail } from '../../utils/validation';
import { MEMBER_COLORS, MAX_NAME_LENGTH } from '../../utils/constants';
import { Relationship } from '../../types/family';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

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
  const [errors, setErrors] = useState<Record<string, string | null>>({});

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
        },
      }),
    );
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <TextInput
          label="Name"
          value={name}
          onChangeText={setName}
          error={errors.name}
          maxLength={MAX_NAME_LENGTH}
          autoCapitalize="words"
          returnKeyType="next"
        />

        {/* Relationship picker */}
        <Text style={styles.fieldLabel}>Relationship</Text>
        <View style={styles.relationshipRow}>
          {RELATIONSHIPS.map((rel) => (
            <TouchableOpacity
              key={rel.value}
              style={[styles.relButton, relationship === rel.value && styles.relButtonActive]}
              onPress={() => setRelationship(rel.value)}
              accessibilityLabel={rel.label}
              accessibilityRole="button"
            >
              <Text style={[styles.relText, relationship === rel.value && styles.relTextActive]}>
                {rel.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          label="Email (optional)"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          returnKeyType="next"
        />

        <TextInput
          label="Phone (optional)"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          returnKeyType="done"
        />

        {/* Color picker */}
        <Text style={styles.fieldLabel}>Avatar Color</Text>
        <View style={styles.colorGrid}>
          {MEMBER_COLORS.map((color) => (
            <TouchableOpacity
              key={color}
              style={[styles.colorCircle, { backgroundColor: color }, avatarColor === color && styles.colorSelected]}
              onPress={() => setAvatarColor(color)}
              accessibilityLabel={`Color ${color}`}
              accessibilityRole="button"
            />
          ))}
        </View>

        <View style={styles.saveSection}>
          <Button
            title="Add Member"
            onPress={handleSave}
            loading={isLoading}
            disabled={isLoading}
            fullWidth
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  fieldLabel: { fontSize: 12, fontWeight: '500', color: colors.textSecondary, marginBottom: spacing.sm },
  relationshipRow: { flexDirection: 'row', marginBottom: spacing.lg },
  relButton: { flex: 1, paddingVertical: spacing.sm, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', marginRight: spacing.xs },
  relButtonActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  relText: { fontSize: 14, fontWeight: '500', color: colors.text },
  relTextActive: { color: colors.textOnPrimary },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.lg },
  colorCircle: { width: 40, height: 40, borderRadius: 20, margin: spacing.xs },
  colorSelected: { borderWidth: 3, borderColor: colors.text },
  saveSection: { marginTop: spacing.md },
});
