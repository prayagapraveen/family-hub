import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { resetPassword, clearError } from '../../store/slices/authSlice';
import { validateEmail } from '../../utils/validation';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import { AuthShell } from '../../components/AuthShell';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type ForgotNav = NativeStackNavigationProp<AuthStackParamList, 'ForgotPassword'>;

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<ForgotNav>();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector((state) => state.auth);

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleReset = async () => {
    dispatch(clearError());
    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;
    const result = await dispatch(resetPassword(email));
    if (result.meta.requestStatus === 'fulfilled') setSent(true);
  };

  if (sent) {
    return (
      <AuthShell brand="FAMILY HUB" title="Check your email" subtitle="We sent a password reset link to your inbox.">
        <View style={styles.successCallout}>
          <Text style={styles.successText}>
            If you don't see it within a few minutes, check your spam folder.
          </Text>
        </View>
        <View style={styles.buttonRow}>
          <Button title="Back to sign in" onPress={() => navigation.navigate('Login')} variant="outline" fullWidth />
        </View>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      brand="FAMILY HUB"
      title="Reset your password"
      subtitle="Enter your email and we'll send you a reset link."
    >
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <TextInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        placeholder="you@example.com"
        returnKeyType="done"
        onSubmitEditing={handleReset}
      />

      <View style={styles.buttonRow}>
        <Button title="Send reset link" onPress={handleReset} loading={isLoading} disabled={isLoading} fullWidth />
      </View>

      <View style={styles.footerRow}>
        <Pressable
          onPress={() => navigation.navigate('Login')}
          style={({ hovered }: { hovered?: boolean }) => [styles.footerLink, hovered && styles.linkHovered]}
        >
          <Text style={styles.linkText}>Back to sign in</Text>
        </Pressable>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  errorBanner: {
    backgroundColor: colors.errorSoft,
    borderWidth: 1,
    borderColor: colors.errorLight,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: { ...typography.body2, color: colors.error },
  successCallout: {
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: colors.success,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  successText: { ...typography.body2, color: colors.success },
  buttonRow: { marginTop: spacing.sm },
  footerRow: { marginTop: spacing.xl, alignItems: 'center' },
  footerLink: { padding: spacing.xs },
  linkText: { ...typography.subtitle2, color: colors.primary },
  linkHovered: { opacity: 0.75 },
});
