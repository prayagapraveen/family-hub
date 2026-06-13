import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { generateInvitation, selectFamilyId } from '../../store/slices/familySlice';
import { buildJoinUrl } from '../../utils/joinUrl';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import Button from '../../components/common/Button';
import { QrCode } from '../../components/QrCode';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }
  return false;
}

async function shareOrCopy(payload: { title?: string; text: string; url?: string }): Promise<'shared' | 'copied' | 'failed'> {
  if (
    Platform.OS === 'web' &&
    typeof navigator !== 'undefined' &&
    typeof (navigator as any).share === 'function'
  ) {
    try {
      await (navigator as any).share(payload);
      return 'shared';
    } catch {
      // user cancelled or unsupported — fall back
    }
  }
  const ok = await copyToClipboard(payload.url ? `${payload.text}\n${payload.url}` : payload.text);
  return ok ? 'copied' : 'failed';
}

export default function InvitationShareScreen() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const userId = useAppSelector((state) => state.auth.user?.uid);
  const family = useAppSelector((state) => state.family.family);

  const timeRemaining = (expiresAt: string): string => {
    const ms = Date.parse(expiresAt) - Date.now();
    if (ms <= 0) return t('family.expired');
    const hours = Math.floor(ms / (60 * 60 * 1000));
    const mins = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
    if (hours > 0) return t('family.expiresInHM', { h: hours, m: mins });
    return t('family.expiresInM', { m: mins });
  };

  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const joinUrl = useMemo(() => (code ? buildJoinUrl(code) : ''), [code]);
  const message = useMemo(() => {
    if (!code) return '';
    const family_name = family?.name ?? t('invite.ourFamily');
    return t('invite.shareMessage', { family: family_name, code });
  }, [code, family, t]);

  const generate = async () => {
    if (!familyId || !userId) return;
    setGenerating(true);
    setError(null);
    const result = await dispatch(generateInvitation({ familyId, byUid: userId }));
    setGenerating(false);
    if (generateInvitation.rejected.match(result)) {
      setError(String(result.payload || t('invite.couldNotCreate')));
      return;
    }
    const inv = result.payload as { code: string; expiresAt: string };
    setCode(inv.code);
    setExpiresAt(inv.expiresAt);
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [familyId, userId]);

  // Re-render the countdown each minute.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!expiresAt) return;
    const id = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const onCopyCode = async () => {
    if (!code) return;
    const ok = await copyToClipboard(code);
    showToast(ok ? t('invite.codeCopied') : t('invite.copyFailLong'));
  };

  const onCopyLink = async () => {
    if (!joinUrl) return;
    const ok = await copyToClipboard(joinUrl);
    showToast(ok ? t('invite.linkCopied') : t('invite.copyFail'));
  };

  const onShare = async () => {
    if (!code) return;
    const result = await shareOrCopy({
      title: t('invite.shareTitle'),
      text: message,
      url: joinUrl || undefined,
    });
    if (result === 'copied') showToast(t('invite.codeLinkCopied'));
    else if (result === 'failed') showToast(t('invite.shareFail'));
  };

  return (
    <View style={styles.container}>
      <ResponsiveContainer>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>{t('invite.title')}</Text>
          <Text style={styles.subtitle}>
            {t('invite.subtitle')}
          </Text>

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            {generating || !code ? (
              <Text style={styles.loadingText}>{t('invite.generating')}</Text>
            ) : (
              <>
                <Text accessibilityLabel={code.split('').join(' ')} style={styles.code}>
                  {code}
                </Text>
                {expiresAt ? (
                  <Text style={styles.meta}>{t('invite.singleUse', { time: timeRemaining(expiresAt) })}</Text>
                ) : null}

                <View style={styles.qrRow}>
                  <QrCode value={joinUrl} label={t('invite.tapEnlarge')} size={120} />
                </View>

                <View style={styles.urlRow}>
                  <Text style={styles.url} numberOfLines={1}>{joinUrl}</Text>
                </View>

                <View style={styles.buttonRow}>
                  <View style={styles.buttonItem}>
                    <Button title={t('invite.copyCode')} onPress={onCopyCode} variant="outline" fullWidth />
                  </View>
                  <View style={styles.buttonItem}>
                    <Button title={t('invite.copyLink')} onPress={onCopyLink} variant="outline" fullWidth />
                  </View>
                </View>
                <View style={styles.shareRow}>
                  <Button title={t('invite.shareInvite')} onPress={onShare} fullWidth />
                </View>

                <Pressable
                  onPress={generate}
                  accessibilityRole="button"
                  style={styles.regenLink}
                  disabled={generating}
                >
                  <Text style={styles.regenText}>{t('invite.regenerate')}</Text>
                </Pressable>
              </>
            )}
          </View>
        </ScrollView>
      </ResponsiveContainer>

      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  title: { ...typography.h1, color: colors.text, marginTop: spacing.lg },
  subtitle: { ...typography.body1, color: colors.textSecondary, marginBottom: spacing.md },
  errorBanner: {
    backgroundColor: colors.errorSoft,
    borderWidth: 1,
    borderColor: colors.errorLight,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  errorText: { ...typography.body2, color: colors.error },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.xs,
  },
  loadingText: { ...typography.body1, color: colors.textSecondary, paddingVertical: spacing.lg },
  code: {
    ...typography.display,
    color: colors.primary,
    letterSpacing: 8,
    textAlign: 'center',
  },
  meta: { ...typography.caption, color: colors.textSecondary },
  qrRow: { marginTop: spacing.sm },
  urlRow: {
    width: '100%',
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
  },
  url: { ...typography.body2, color: colors.textSecondary, textAlign: 'center' },
  buttonRow: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
  buttonItem: { flex: 1 },
  shareRow: { width: '100%' },
  regenLink: { padding: spacing.sm },
  regenText: { ...typography.subtitle2, color: colors.textMuted },
  toast: {
    position: 'absolute',
    bottom: spacing.xl,
    alignSelf: 'center',
    backgroundColor: colors.text,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  toastText: { ...typography.body2, color: colors.textOnPrimary },
});
