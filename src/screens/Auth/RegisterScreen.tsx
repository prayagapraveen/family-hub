import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { signUp, signInWithGoogle, clearError } from '../../store/slices/authSlice';
import { validateEmail, validatePassword } from '../../utils/validation';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { AuthShell } from '../../components/AuthShell';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { MAX_NAME_LENGTH } from '../../utils/constants';

type RegisterNav = NativeStackNavigationProp<AuthStackParamList, 'Register'>;

export default function RegisterScreen() {
  const navigation = useNavigation<RegisterNav>();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector((state) => state.auth);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const handleRegister = () => {
    dispatch(clearError());
    const newErrors: Record<string, string | null> = {};
    if (!displayName.trim()) newErrors.name = 'Name is required';
    else if (displayName.length > MAX_NAME_LENGTH) newErrors.name = `Max ${MAX_NAME_LENGTH} characters`;
    newErrors.email = validateEmail(email);
    newErrors.password = validatePassword(password);
    if (password !== confirmPassword) newErrors.confirm = 'Passwords do not match';
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;
    dispatch(signUp({ email, password, displayName: displayName.trim() }));
  };

  return (
    <AuthShell brand="FAMILY HUB" title="Create your account" subtitle="Start coordinating your family's schedule.">
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.googleRow}>
        <GoogleSignInButton
          onPress={() => {
            dispatch(clearError());
            dispatch(signInWithGoogle());
          }}
          loading={isLoading}
          disabled={isLoading}
          label="Sign up with Google"
        />
      </View>

      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.divider} />
      </View>

      <TextInput
        label="Name"
        value={displayName}
        onChangeText={setDisplayName}
        error={errors.name}
        autoCapitalize="words"
        maxLength={MAX_NAME_LENGTH}
        placeholder="What should we call you?"
        returnKeyType="next"
      />

      <TextInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        placeholder="you@example.com"
        returnKeyType="next"
      />

      <TextInput
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        helper="At least 8 characters"
        placeholder="Create a password"
        returnKeyType="next"
      />

      <TextInput
        label="Confirm password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirm}
        secureTextEntry
        placeholder="Repeat password"
        returnKeyType="done"
        onSubmitEditing={handleRegister}
      />

      <View style={styles.buttonRow}>
        <Button title="Create account" onPress={handleRegister} loading={isLoading} disabled={isLoading} fullWidth />
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.secondaryText}>Already have an account?</Text>
        <Pressable
          onPress={() => navigation.navigate('Login')}
          style={({ hovered }: { hovered?: boolean }) => [styles.footerLink, hovered && styles.linkHovered]}
        >
          <Text style={styles.linkText}>Sign in</Text>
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
  googleRow: { marginBottom: spacing.md },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  divider: { flex: 1, height: 1, backgroundColor: colors.divider },
  dividerText: { ...typography.caption, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 },
  buttonRow: { marginTop: spacing.sm },
  footerRow: {
    marginTop: spacing.xl,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerLink: { marginLeft: spacing.xs, padding: spacing.xs },
  linkText: { ...typography.subtitle2, color: colors.primary },
  linkHovered: { opacity: 0.75 },
  secondaryText: { ...typography.body2, color: colors.textSecondary },
});
