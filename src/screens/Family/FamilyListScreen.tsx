import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { FamilyStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  cancelInvitation,
  leaveFamily,
  selectFamily,
  selectFamilyId,
  selectMembers,
  selectInvitations,
  updateFamilyName,
} from '../../store/slices/familySlice';
import { signOut } from '../../store/slices/authSlice';
import MemberAvatar from '../../components/MemberAvatar';
import LoadingIndicator from '../../components/LoadingIndicator';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import Button from '../../components/common/Button';
import TextInput from '../../components/common/TextInput';
import { confirmDestructive } from '../../utils/confirm';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type FamilyNav = NativeStackNavigationProp<FamilyStackParamList, 'FamilyList'>;

// Web-safe info alert: react-native-web's Alert.alert doesn't render in browsers.
const notify = (title: string, message: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.alert(`${title}\n\n${message}`);
};

export default function FamilyListScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<FamilyNav>();

  const timeRemaining = (expiresAt: string): string => {
    const ms = Date.parse(expiresAt) - Date.now();
    if (ms <= 0) return t('family.expired');
    const hours = Math.floor(ms / (60 * 60 * 1000));
    const mins = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
    if (hours > 0) return t('family.expiresInHM', { h: hours, m: mins });
    return t('family.expiresInM', { m: mins });
  };

  const dispatch = useAppDispatch();
  const family = useAppSelector(selectFamily);
  const familyId = useAppSelector(selectFamilyId);
  const members = useAppSelector(selectMembers);
  const invitations = useAppSelector(selectInvitations);
  const isLoading = useAppSelector((state) => state.family.isLoading);
  const currentUid = useAppSelector((state) => state.auth.user?.uid);
  const accountHolderCount = members.filter((m) => m.uid != null).length;

  const [editingName, setEditingName] = useState(false);
  const [pendingName, setPendingName] = useState(family?.name ?? '');

  const startEditName = () => {
    setPendingName(family?.name ?? '');
    setEditingName(true);
  };

  const saveName = async () => {
    if (!familyId || !currentUid) return;
    const trimmed = pendingName.trim();
    if (!trimmed) {
      setEditingName(false);
      return;
    }
    if (trimmed !== family?.name) {
      await dispatch(updateFamilyName({ familyId, name: trimmed, byUid: currentUid }));
    }
    setEditingName(false);
  };

  const handleCancelInvitation = (invitationId: string) => {
    if (!familyId) return;
    confirmDestructive(
      t('family.cancelInviteTitle'),
      t('family.cancelInviteMsg'),
      () => dispatch(cancelInvitation({ familyId, invitationId })),
      t('family.cancelInviteTitle'),
    );
  };

  const handleLeaveFamily = () => {
    const me = members.find((m) => m.uid === currentUid);
    if (!familyId || !currentUid || !me) return;
    if (accountHolderCount <= 1) {
      notify(t('family.cannotLeaveTitle'), t('family.onlyMemberHint'));
      return;
    }
    confirmDestructive(
      t('family.leaveTitle'),
      t('family.leaveMsg'),
      async () => {
        await dispatch(leaveFamily({ uid: currentUid, familyId, memberId: me.id }));
        await dispatch(signOut());
      },
      t('family.leaveFamily'),
    );
  };

  if (isLoading && members.length === 0 && !family) {
    return <LoadingIndicator message={t('family.loading')} />;
  }

  return (
    <View style={styles.container}>
      <ResponsiveContainer>
        <FlatList
          data={members}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View>
              <View style={styles.headerCard}>
                {editingName ? (
                  <View style={styles.editNameRow}>
                    <View style={{ flex: 1 }}>
                      <TextInput
                        label={t('family.familyName')}
                        value={pendingName}
                        onChangeText={setPendingName}
                        autoFocus
                        maxLength={60}
                        onSubmitEditing={saveName}
                      />
                    </View>
                    <Button title={t('common.save')} onPress={saveName} size="sm" />
                  </View>
                ) : (
                  <Pressable
                    onPress={startEditName}
                    accessibilityRole="button"
                    accessibilityLabel={t('family.familyName')}
                    style={({ hovered }: { hovered?: boolean }) => [
                      styles.familyNameRow,
                      hovered && styles.familyNameRowHover,
                    ]}
                  >
                    <Text style={styles.familyName}>{family?.name ?? t('family.yourFamily')}</Text>
                    <Text style={styles.familyNameEdit}>{t('family.edit')}</Text>
                  </Pressable>
                )}
              </View>

              <View style={styles.actionRow}>
                <View style={styles.actionItem}>
                  <Button
                    title={t('family.invite')}
                    onPress={() => navigation.navigate('InvitationShare')}
                    fullWidth
                  />
                </View>
                <View style={styles.actionItem}>
                  <Button
                    title={t('family.addTracked')}
                    onPress={() => navigation.navigate('AddFamilyMember')}
                    variant="outline"
                    fullWidth
                  />
                </View>
              </View>

              {invitations.length > 0 ? (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>{t('family.outstandingInvites')}</Text>
                  {invitations.map((inv) => (
                    <View key={inv.id} style={styles.inviteCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.inviteCode}>{inv.code}</Text>
                        <Text style={styles.inviteMeta}>{timeRemaining(inv.expiresAt)}</Text>
                      </View>
                      <Pressable
                        onPress={() => handleCancelInvitation(inv.id)}
                        accessibilityRole="button"
                        accessibilityLabel={t('family.cancelInviteTitle')}
                        style={styles.inviteCancel}
                      >
                        <Text style={styles.inviteCancelText}>{t('common.cancel')}</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}

              <Text style={styles.sectionTitle}>{t('family.members')}</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isAccountHolder = item.uid != null;
            const isYou = item.uid === currentUid;
            return (
              <Pressable
                onPress={() => navigation.navigate('EditFamilyMember', { memberId: item.id })}
                accessibilityRole="button"
                accessibilityLabel={item.name}
                style={({ hovered }: { hovered?: boolean }) => [
                  styles.card,
                  hovered && styles.cardHover,
                ]}
              >
                <MemberAvatar
                  name={item.name}
                  color={item.avatarColor}
                  emoji={item.emoji}
                  size="large"
                />
                <View style={styles.info}>
                  <Text style={styles.name}>
                    {item.name}
                    {isYou ? ` ${t('family.you')}` : ''}
                  </Text>
                  <Text style={styles.relation}>{String(item.relationship)}</Text>
                  <Text style={[styles.badge, isAccountHolder ? styles.badgeAccount : styles.badgeTracked]}>
                    {isAccountHolder ? t('family.accountHolder') : t('family.tracked')}
                  </Text>
                  {item.email ? <Text style={styles.contact}>{item.email}</Text> : null}
                </View>
              </Pressable>
            );
          }}
          ListFooterComponent={
            <View style={styles.footer}>
              <View style={styles.divider} />
              <Pressable
                onPress={handleLeaveFamily}
                accessibilityRole="button"
                style={styles.leaveLink}
              >
                <Text style={styles.leaveText}>{t('family.leaveFamily')}</Text>
              </Pressable>
              {accountHolderCount <= 1 ? (
                <Text style={styles.leaveHint}>
                  {t('family.onlyMemberHint')}
                </Text>
              ) : null}
            </View>
          }
        />
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  headerCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.xs,
  },
  familyNameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  familyNameRowHover: { opacity: 0.85 },
  familyName: { ...typography.h2, color: colors.text, flex: 1 },
  familyNameEdit: { ...typography.subtitle2, color: colors.primary, marginLeft: spacing.md },
  editNameRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  actionItem: { flex: 1 },
  section: { marginBottom: spacing.md },
  sectionTitle: {
    ...typography.overline,
    color: colors.textMuted,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  inviteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  inviteCode: { ...typography.h2, color: colors.primary, letterSpacing: 4 },
  inviteMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  inviteCancel: { padding: spacing.xs },
  inviteCancelText: { ...typography.subtitle2, color: colors.error },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.xs,
  },
  cardHover: { backgroundColor: colors.surfaceHover, borderColor: colors.borderStrong },
  info: { flex: 1, marginLeft: spacing.md },
  name: { ...typography.subtitle1, color: colors.text },
  relation: { ...typography.caption, color: colors.textSecondary, textTransform: 'capitalize', marginTop: 2 },
  badge: { ...typography.caption, fontWeight: '600', marginTop: 2 },
  badgeAccount: { color: colors.primary },
  badgeTracked: { color: colors.textMuted },
  contact: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  footer: { marginTop: spacing.xl },
  divider: { height: 1, backgroundColor: colors.divider, marginBottom: spacing.lg },
  leaveLink: { alignItems: 'center', padding: spacing.sm },
  leaveText: { ...typography.subtitle2, color: colors.error },
  leaveHint: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.xs },
});
