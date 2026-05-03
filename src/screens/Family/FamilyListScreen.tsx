import React, { useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { FamilyStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchFamilyMembers, removeFamilyMember } from '../../store/slices/familySlice';
import MemberAvatar from '../../components/MemberAvatar';
import EmptyState from '../../components/EmptyState';
import LoadingIndicator from '../../components/LoadingIndicator';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type FamilyNav = NativeStackNavigationProp<FamilyStackParamList, 'FamilyList'>;

export default function FamilyListScreen() {
  const navigation = useNavigation<FamilyNav>();
  const dispatch = useAppDispatch();
  const { members, isLoading } = useAppSelector((state) => state.family);
  const userId = useAppSelector((state) => state.auth.user?.uid);

  useEffect(() => {
    if (userId) dispatch(fetchFamilyMembers(userId));
  }, [userId]);

  const handleRefresh = useCallback(() => {
    if (userId) dispatch(fetchFamilyMembers(userId));
  }, [userId]);

  const handleDelete = (memberId: string, memberName: string) => {
    Alert.alert(
      'Remove Member',
      `Remove ${memberName} from your family? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            if (userId) dispatch(removeFamilyMember({ userId, memberId }));
          },
        },
      ],
    );
  };

  if (isLoading && members.length === 0) {
    return <LoadingIndicator message="Loading family members..." />;
  }

  return (
    <View style={styles.container}>
      <ResponsiveContainer>
        <FlatList
          data={members}
          keyExtractor={(item) => item.id}
          contentContainerStyle={members.length === 0 ? styles.emptyContainer : styles.list}
          refreshControl={<RefreshControl refreshing={isLoading} onRefresh={handleRefresh} colors={[colors.primary]} />}
          ListEmptyComponent={
            <EmptyState
              title="No family members yet"
              message="Add your spouse, kids, or parents to start coordinating schedules together."
              actionLabel="Add member"
              onAction={() => navigation.navigate('AddFamilyMember')}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <MemberAvatar name={item.name} color={item.avatarColor} emoji={item.emoji} size="large" />
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.relation}>{item.relationship}</Text>
                {item.email ? <Text style={styles.contact}>{item.email}</Text> : null}
                {item.phone ? <Text style={styles.contact}>{item.phone}</Text> : null}
              </View>
              <TouchableOpacity
                onPress={() => handleDelete(item.id, item.name)}
                style={styles.deleteBtn}
                accessibilityLabel={`Remove ${item.name}`}
                accessibilityRole="button"
              >
                <Text style={styles.deleteIcon}>×</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      </ResponsiveContainer>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddFamilyMember')}
        accessibilityLabel="Add family member"
        accessibilityRole="button"
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.sm },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadows.xs,
  },
  info: { flex: 1, marginLeft: spacing.md },
  name: { ...typography.subtitle1, color: colors.text },
  relation: { ...typography.caption, color: colors.textSecondary, textTransform: 'capitalize', marginTop: 2 },
  contact: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  deleteBtn: { width: 36, height: 36, borderRadius: borderRadius.full, justifyContent: 'center', alignItems: 'center' },
  deleteIcon: { fontSize: 22, fontWeight: '500', color: colors.textMuted },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.md,
  },
  fabText: { fontSize: 28, color: colors.textOnPrimary, lineHeight: 30, fontWeight: '300' },
});
