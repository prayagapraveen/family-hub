import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import type { OnboardingStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { joinFamilyWithCode } from '../../store/slices/familySlice';
import { setPendingJoinCode } from '../../store/slices/authSlice';
import { isValidCodeShape } from '../../utils/inviteCode';
import { CodeInput } from '../../components/CodeInput';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type JoinFamilyNav = NativeStackNavigationProp<OnboardingStackParamList, 'JoinFamily'>;
type JoinFamilyRoute = NativeStackScreenProps<OnboardingStackParamList, 'JoinFamily'>['route'];

const errorMessages: Record<string, string> = {
  invalid: 'That code doesn’t match any invitation. Double-check the digits.',
  expired: 'That invitation has expired. Ask for a new code.',
  consumed: 'That invitation has already been used. Ask for a new code.',
  'already-in-family': 'You are already in a family. Sign out and try again.',
  unknown: 'Something went wrong. Try again in a moment.',
  malformed: 'The link you followed didn’t include a valid code. Enter it manually.',
};

export default function JoinFamilyScreen() {
  const navigation = useNavigation<JoinFamilyNav>();
  const route = useRoute<JoinFamilyRoute>();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const pendingJoinCode = useAppSelector((state) => state.auth.pendingJoinCode);
  const isLoading = useAppSelector((state) => state.family.isLoading);

  const initialFromRoute = route.params?.code;
  const initial = (initialFromRoute && isValidCodeShape(initialFromRoute) ? initialFromRoute : null)
    ?? (pendingJoinCode && isValidCodeShape(pendingJoinCode) ? pendingJoinCode : null)
    ?? '';

  const [code, setCode] = useState<string>(initial);
  const [errorKey, setErrorKey] = useState<string | null>(
    (initialFromRoute && !isValidCodeShape(initialFromRoute)) ? 'malformed' : null,
  );

  useEffect(() => {
    if (pendingJoinCode) {
      // Consume the pending code so it doesn't re-pre-fill on next mount.
      dispatch(setPendingJoinCode(null));
    }
  }, [pendingJoinCode, dispatch]);

  const handleJoin = async (override?: string) => {
    const candidate = override ?? code;
    if (!user) return;
    if (!isValidCodeShape(candidate)) {
      setErrorKey('invalid');
      return;
    }
    setErrorKey(null);
    const result = await dispatch(
      joinFamilyWithCode({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        authProvider: user.authProvider,
        code: candidate,
      }),
    );
    if (joinFamilyWithCode.rejected.match(result)) {
      const key = (result.payload as string) || 'unknown';
      setErrorKey(key);
    }
    // On success, AppInitializer flips userDoc → onboardingStatus 'in-family'
    // and RootNavigator routes to Main. Nothing more needed here.
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ResponsiveContainer>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Join an existing family</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code someone in your family shared with you.
          </Text>

          <View style={styles.codeWrap}>
            <CodeInput
              value={code}
              onChange={(next) => {
                setCode(next);
                if (errorKey) setErrorKey(null);
              }}
              onComplete={(complete) => handleJoin(complete)}
              error={!!errorKey && errorKey !== 'malformed'}
              autoFocus
            />
          </View>

          {errorKey ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMessages[errorKey] ?? errorMessages.unknown}</Text>
            </View>
          ) : null}

          <View style={styles.buttonRow}>
            <Button
              title={isLoading ? 'Joining…' : 'Join family'}
              onPress={() => handleJoin()}
              loading={isLoading}
              disabled={isLoading || !isValidCodeShape(code)}
              fullWidth
            />
          </View>

          <Pressable
            onPress={() => navigation.navigate('OnboardingHome')}
            accessibilityRole="button"
            style={styles.backLink}
          >
            <Text style={styles.backLinkText}>Start a new family instead</Text>
          </Pressable>
        </ScrollView>
      </ResponsiveContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  title: { ...typography.h1, color: colors.text, marginTop: spacing.lg },
  subtitle: { ...typography.body1, color: colors.textSecondary, marginBottom: spacing.lg },
  codeWrap: { marginVertical: spacing.lg },
  errorBanner: {
    backgroundColor: colors.errorSoft,
    borderWidth: 1,
    borderColor: colors.errorLight,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  errorText: { ...typography.body2, color: colors.error },
  buttonRow: { marginTop: spacing.md },
  backLink: { alignItems: 'center', marginTop: spacing.lg, padding: spacing.sm },
  backLinkText: { ...typography.subtitle2, color: colors.primary },
});
