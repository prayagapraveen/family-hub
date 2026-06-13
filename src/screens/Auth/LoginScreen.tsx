import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { signIn, signInWithGoogle, clearError } from '../../store/slices/authSlice';
import { validateEmail, validatePassword } from '../../utils/validation';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { AuthShell } from '../../components/AuthShell';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type LoginNav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

export default function LoginScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<LoginNav>();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector((state) => state.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handleLogin = () => {
    dispatch(clearError());
    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    setEmailError(eErr);
    setPasswordError(pErr);
    if (eErr || pErr) return;
    dispatch(signIn({ email, password }));
  };

  return (
    <AuthShell brand="FAMILY HUB" title={t('auth.welcomeBack')} subtitle={t('auth.loginSubtitle')}>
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
        />
      </View>

      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <Text style={styles.dividerText}>{t('auth.or')}</Text>
        <View style={styles.divider} />
      </View>

      <TextInput
        label={t('auth.email')}
        value={email}
        onChangeText={setEmail}
        error={emailError}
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
        error={passwordError}
        secureTextEntry
        autoComplete="password"
        placeholder={t('auth.passwordPlaceholder')}
        returnKeyType="done"
        onSubmitEditing={handleLogin}
      />

      <Pressable
        onPress={() => navigation.navigate('ForgotPassword')}
        style={({ hovered }: { hovered?: boolean }) => [styles.forgotLink, hovered && styles.linkHovered]}
      >
        <Text style={styles.linkText}>{t('auth.forgotPassword')}</Text>
      </Pressable>

      <View style={styles.buttonRow}>
        <Button title={t('auth.signIn')} onPress={handleLogin} loading={isLoading} disabled={isLoading} fullWidth />
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.secondaryText}>{t('auth.noAccount')}</Text>
        <Pressable
          onPress={() => navigation.navigate('Register')}
          style={({ hovered }: { hovered?: boolean }) => [styles.footerLink, hovered && styles.linkHovered]}
        >
          <Text style={styles.linkText}>{t('auth.createOne')}</Text>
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
  forgotLink: { alignSelf: 'flex-end', marginBottom: spacing.lg, marginTop: -spacing.xs, padding: spacing.xs },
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
