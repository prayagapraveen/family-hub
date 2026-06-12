import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Alert } from 'react-native';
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
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type FamilyNav = NativeStackNavigationProp<FamilyStackParamList, 'FamilyList'>;

function timeRemaining(expiresAt: string): string {
  const ms = Date.parse(expiresAt) - Date.now();
  if (ms <= 0) return 'Expired';
  const hours = Math.floor(ms / (60 * 60 * 1000));
  const mins = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
  if (hours > 0) return `Expires in ${hours}h ${mins}m`;
  return `Expires in ${mins}m`;
}

export default function FamilyListScreen() {
  const navigation = useNavigation<FamilyNav>();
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
    Alert.alert('Cancel invitation', 'Cancel this invitation? The code will stop working.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel invitation',
        style: 'destructive',
        onPress: () => dispatch(cancelInvitation({ familyId, invitationId })),
      },
    ]);
  };

  const handleLeaveFamily = () => {
    const me = members.find((m) => m.uid === currentUid);
    if (!familyId || !currentUid || !me) return;
    if (accountHolderCount <= 1) {
      Alert.alert(
        'Cannot leave',
        'You are the only signed-in member. Invite another adult before leaving.',
      );
      return;
    }
    Alert.alert(
      'Leave family',
      'You will lose access to this family\'s data. This cannot be undone.',
      [
        { text: 'Stay', style: 'cancel' },
        {
          text: 'Leave family',
          style: 'destructive',
          onPress: async () => {
            await dispatch(leaveFamily({ uid: currentUid, familyId, memberId: me.id }));
            await dispatch(signOut());
          },
        },
      ],
    );
  };

  if (isLoading && members.length === 0 && !family) {
    return <LoadingIndicator message="Loading family…" />;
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
                        label="Family name"
                        value={pendingName}
                        onChangeText={setPendingName}
                        autoFocus
                        maxLength={60}
                        onSubmitEditing={saveName}
                      />
                    </View>
                    <Button title="Save" onPress={saveName} size="sm" />
                  </View>
                ) : (
                  <Pressable
                    onPress={startEditName}
                    accessibilityRole="button"
                    accessibilityLabel="Edit family name"
                    style={({ hovered }: { hovered?: boolean }) => [
                      styles.familyNameRow,
                      hovered && styles.familyNameRowHover,
                    ]}
                  >
                    <Text style={styles.familyName}>{family?.name ?? 'Your family'}</Text>
                    <Text style={styles.familyNameEdit}>Edit</Text>
                  </Pressable>
                )}
              </View>

              <View style={styles.actionRow}>
                <View style={styles.actionItem}>
                  <Button
                    title="Invite a family member"
                    onPress={() => navigation.navigate('InvitationShare')}
                    fullWidth
                  />
                </View>
                <View style={styles.actionItem}>
                  <Button
                    title="Add a kid or someone we track"
                    onPress={() => navigation.navigate('AddFamilyMember')}
                    variant="outline"
                    fullWidth
                  />
                </View>
              </View>

              {invitations.length > 0 ? (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Outstanding invitations</Text>
                  {invitations.map((inv) => (
                    <View key={inv.id} style={styles.inviteCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.inviteCode}>{inv.code}</Text>
                        <Text style={styles.inviteMeta}>{timeRemaining(inv.expiresAt)}</Text>
                      </View>
                      <Pressable
                        onPress={() => handleCancelInvitation(inv.id)}
                        accessibilityRole="button"
                        accessibilityLabel="Cancel invitation"
                        style={styles.inviteCancel}
                      >
                        <Text style={styles.inviteCancelText}>Cancel</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}

              <Text style={styles.sectionTitle}>Members</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isAccountHolder = item.uid != null;
            const isYou = item.uid === currentUid;
            return (
              <Pressable
                onPress={() => navigation.navigate('EditFamilyMember', { memberId: item.id })}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${item.name}`}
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
                    {isYou ? ' (You)' : ''}
                  </Text>
                  <Text style={styles.relation}>{String(item.relationship)}</Text>
                  <Text style={[styles.badge, isAccountHolder ? styles.badgeAccount : styles.badgeTracked]}>
                    {isAccountHolder ? 'Account holder' : 'Tracked'}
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
                <Text style={styles.leaveText}>Leave family</Text>
              </Pressable>
              {accountHolderCount <= 1 ? (
                <Text style={styles.leaveHint}>
                  You are the only signed-in member. Invite another adult before leaving.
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
