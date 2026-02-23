import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, ScrollView, Platform, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { resetPassword, clearError } from '../../store/slices/authSlice';
import { validateEmail } from '../../utils/validation';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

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
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.successTitle}>Email Sent</Text>
        <Text style={styles.successMsg}>
          Check your email for a password reset link.
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.backLink}>
          <Text style={styles.linkText}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Reset Password</Text>
        <Text style={styles.subtitle}>
          Enter your email address and we will send you a link to reset your password.
        </Text>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <TextInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          error={emailError}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          returnKeyType="done"
          onSubmitEditing={handleReset}
        />

        <Button
          title="Send Reset Link"
          onPress={handleReset}
          loading={isLoading}
          disabled={isLoading}
          fullWidth
        />

        <TouchableOpacity
          onPress={() => navigation.navigate('Login')}
          style={styles.backLink}
        >
          <Text style={styles.linkText}>Back to Login</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  title: { fontSize: 28, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  subtitle: { fontSize: 16, color: colors.textSecondary, marginBottom: spacing.xl, lineHeight: 22 },
  errorBanner: { backgroundColor: '#FFEBEE', borderRadius: 8, padding: spacing.md, marginBottom: spacing.md },
  errorText: { color: colors.error, fontSize: 14 },
  backLink: { alignItems: 'center', marginTop: spacing.lg },
  linkText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  successTitle: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  successMsg: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xl, lineHeight: 22 },
});
