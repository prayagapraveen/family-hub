import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import MemberAvatar from '../MemberAvatar';

interface Member { id: string; name: string; color: string }
interface Props { members: Member[]; selectedIds: string[]; onToggle: (id: string) => void }

export default function FamilyMemberFilter({ members, selectedIds, onToggle }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.container} contentContainerStyle={styles.content}>
      {members.map((m) => (
        <MemberAvatar key={m.id} name={m.name} color={m.color} size="small" selected={selectedIds.includes(m.id)} onPress={() => onToggle(m.id)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { maxHeight: 56 },
  content: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
});
