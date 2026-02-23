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
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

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
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        contentContainerStyle={members.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={handleRefresh} colors={[colors.primary]} />}
        ListEmptyComponent={
          <EmptyState
            title="No Members"
            message="No family members yet"
            actionLabel="Add Member"
            onAction={() => navigation.navigate('AddFamilyMember')}
          />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <MemberAvatar name={item.name} color={item.avatarColor} size="large" />
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.relation}>{item.relationship}</Text>
              {item.email && <Text style={styles.contact}>{item.email}</Text>}
              {item.phone && <Text style={styles.contact}>{item.phone}</Text>}
            </View>
            <TouchableOpacity
              onPress={() => handleDelete(item.id, item.name)}
              style={styles.deleteBtn}
              accessibilityLabel={`Remove ${item.name}`}
              accessibilityRole="button"
            >
              <Text style={styles.deleteIcon}>X</Text>
            </TouchableOpacity>
          </View>
        )}
      />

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
  list: { padding: spacing.md },
  emptyContainer: { flex: 1 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md, marginBottom: spacing.sm, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 2 },
  info: { flex: 1, marginLeft: spacing.md },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  relation: { fontSize: 13, color: colors.textSecondary, textTransform: 'capitalize', marginTop: 2 },
  contact: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  deleteBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  deleteIcon: { fontSize: 16, fontWeight: '700', color: colors.error },
  fab: { position: 'absolute', bottom: spacing.lg, right: spacing.lg, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 4 },
  fabText: { fontSize: 28, color: colors.textOnPrimary, lineHeight: 30 },
});
