import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Pressable, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { OnboardingStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { createNewFamily } from '../../store/slices/familySlice';
import { defaultFamilyName } from '../../utils/familyName';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type OnbNav = NativeStackNavigationProp<OnboardingStackParamList, 'OnboardingHome'>;

export default function OnboardingScreen() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation<OnbNav>();
  const user = useAppSelector((state) => state.auth.user);
  const isLoading = useAppSelector((state) => state.family.isLoading);

  const initialName = user?.displayName?.trim() || (user?.email?.split('@')[0] ?? '');
  const [displayName, setDisplayName] = useState(initialName);
  const [showHelp, setShowHelp] = useState(false);

  const handleStart = async () => {
    if (!user) return;
    if (!displayName.trim()) {
      Alert.alert('Your name', 'Please enter the name you go by, so others can see who created the family.');
      return;
    }
    const result = await dispatch(
      createNewFamily({
        uid: user.uid,
        email: user.email,
        displayName: displayName.trim(),
        photoURL: user.photoURL ?? null,
        authProvider: user.authProvider,
      }),
    );
    if (createNewFamily.rejected.match(result)) {
      Alert.alert('Could not create family', String(result.payload || 'Unexpected error'));
    }
  };

  const previewFamilyName = defaultFamilyName(displayName);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ResponsiveContainer>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Start a family</Text>
          <Text style={styles.subtitle}>
            One household, one shared calendar. Set up your family below — or jump in with a code
            someone already shared.
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Start a family</Text>
            <Text style={styles.cardBody}>
              You'll be the first member. Invite others anytime from the Family screen.
            </Text>
            <TextInput
              label="Your name"
              value={displayName}
              onChangeText={setDisplayName}
              maxLength={50}
              placeholder="e.g. Praveen Prayaga"
            />
            <Text style={styles.preview}>Family name: {previewFamilyName} (you can change later)</Text>
            <Button
              title={isLoading ? 'Creating…' : 'Start a family'}
              onPress={handleStart}
              loading={isLoading}
              disabled={isLoading}
              fullWidth
            />
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Join your family</Text>
            <Text style={styles.cardBody}>
              Got a 6-digit code? Use it to join a family that's already set up.
            </Text>
            <Button
              title="I have a code"
              variant="outline"
              onPress={() => navigation.navigate('JoinFamily', {})}
              fullWidth
            />
          </View>

          <Pressable
            onPress={() => setShowHelp((s) => !s)}
            accessibilityRole="button"
            style={styles.helpToggle}
          >
            <Text style={styles.helpToggleText}>{showHelp ? 'Hide help' : 'Why am I seeing this?'}</Text>
          </Pressable>

          {showHelp ? (
            <View style={styles.helpBox}>
              <Text style={styles.helpText}>
                Family Hub stores schedules and lists for one household at a time. The first time you
                sign in, you choose to start a new family (becoming its first member) or join one
                using a 6-digit code that another member shares with you. Once you're in, everyone in
                the family sees the same calendar, members, and presets in real time.
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </ResponsiveContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  title: { ...typography.h1, color: colors.text, marginTop: spacing.lg },
  subtitle: { ...typography.body1, color: colors.textSecondary, marginBottom: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.xs,
    gap: spacing.sm,
  },
  cardTitle: { ...typography.h3, color: colors.text },
  cardBody: { ...typography.body2, color: colors.textSecondary, marginBottom: spacing.sm },
  preview: { ...typography.caption, color: colors.textMuted, fontStyle: 'italic', marginBottom: spacing.sm },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.sm },
  divider: { flex: 1, height: 1, backgroundColor: colors.divider },
  dividerText: { ...typography.caption, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 },
  helpToggle: { alignItems: 'center', marginTop: spacing.md, padding: spacing.sm },
  helpToggleText: { ...typography.subtitle2, color: colors.primary },
  helpBox: { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.md, padding: spacing.md, marginTop: -spacing.sm },
  helpText: { ...typography.body2, color: colors.textSecondary, lineHeight: 20 },
});
