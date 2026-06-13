import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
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
    if (!displayName.trim()) newErrors.name = t('auth.nameRequired');
    else if (displayName.length > MAX_NAME_LENGTH) newErrors.name = t('auth.nameMax', { count: MAX_NAME_LENGTH });
    newErrors.email = validateEmail(email);
    newErrors.password = validatePassword(password);
    if (password !== confirmPassword) newErrors.confirm = t('validation.passwordsNoMatch');
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;
    dispatch(signUp({ email, password, displayName: displayName.trim() }));
  };

  return (
    <AuthShell brand="FAMILY HUB" title={t('auth.createAccount')} subtitle={t('auth.registerSubtitle')}>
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
          label={t('auth.signUpGoogle')}
        />
      </View>

      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <Text style={styles.dividerText}>{t('auth.or')}</Text>
        <View style={styles.divider} />
      </View>

      <TextInput
        label={t('auth.name')}
        value={displayName}
        onChangeText={setDisplayName}
        error={errors.name}
        autoCapitalize="words"
        maxLength={MAX_NAME_LENGTH}
        placeholder={t('auth.namePlaceholder')}
        returnKeyType="next"
      />

      <TextInput
        label={t('auth.email')}
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        placeholder={t('auth.emailPlaceholder')}
        returnKeyType="next"
      />

      <TextInput
        label={t('auth.password')}
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        helper={t('auth.passwordHelper')}
        placeholder={t('auth.createPasswordPlaceholder')}
        returnKeyType="next"
      />

      <TextInput
        label={t('auth.confirmPassword')}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirm}
        secureTextEntry
        placeholder={t('auth.confirmPlaceholder')}
        returnKeyType="done"
        onSubmitEditing={handleRegister}
      />

      <View style={styles.buttonRow}>
        <Button title={t('auth.createAccountBtn')} onPress={handleRegister} loading={isLoading} disabled={isLoading} fullWidth />
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.secondaryText}>{t('auth.haveAccount')}</Text>
        <Pressable
          onPress={() => navigation.navigate('Login')}
          style={({ hovered }: { hovered?: boolean }) => [styles.footerLink, hovered && styles.linkHovered]}
        >
          <Text style={styles.linkText}>{t('auth.signIn')}</Text>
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
