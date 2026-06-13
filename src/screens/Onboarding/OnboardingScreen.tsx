import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Pressable, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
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

// Web-safe info alert: react-native-web's Alert.alert doesn't render in browsers.
const notify = (title: string, message: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
};

export default function OnboardingScreen() {
  const { t } = useTranslation();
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
      notify(t('onboarding.nameNeededTitle'), t('onboarding.nameNeededMsg'));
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
      notify(t('onboarding.createFailTitle'), String(result.payload || t('onboarding.unexpectedError')));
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
          <Text style={styles.title}>{t('onboarding.startFamily')}</Text>
          <Text style={styles.subtitle}>
            {t('onboarding.subtitle')}
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('onboarding.startFamily')}</Text>
            <Text style={styles.cardBody}>
              {t('onboarding.startFamilyBody')}
            </Text>
            <TextInput
              label={t('onboarding.yourName')}
              value={displayName}
              onChangeText={setDisplayName}
              maxLength={50}
              placeholder={t('onboarding.yourNamePlaceholder')}
            />
            <Text style={styles.preview}>{t('onboarding.familyNamePreview', { name: previewFamilyName })}</Text>
            <Button
              title={isLoading ? t('onboarding.creating') : t('onboarding.startFamily')}
              onPress={handleStart}
              loading={isLoading}
              disabled={isLoading}
              fullWidth
            />
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>{t('auth.or')}</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('onboarding.joinFamily')}</Text>
            <Text style={styles.cardBody}>
              {t('onboarding.joinFamilyBody')}
            </Text>
            <Button
              title={t('onboarding.haveCode')}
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
            <Text style={styles.helpToggleText}>{showHelp ? t('onboarding.hideHelp') : t('onboarding.whySeeing')}</Text>
          </Pressable>

          {showHelp ? (
            <View style={styles.helpBox}>
              <Text style={styles.helpText}>
                {t('onboarding.helpText')}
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
