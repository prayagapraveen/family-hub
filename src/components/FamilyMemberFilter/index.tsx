import React from 'react';
import {
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
} from 'react-native';
import MemberAvatar from '../MemberAvatar';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, touchTargetSize } from '../../theme/spacing';

interface FamilyMember {
  id: string;
  name: string;
  color: string;
}

interface FamilyMemberFilterProps {
  members: FamilyMember[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}

const FamilyMemberFilter: React.FC<FamilyMemberFilterProps> = ({
  members,
  selectedIds,
  onToggle,
}) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
      accessibilityRole="toolbar"
      accessibilityLabel="Family member filter"
    >
      {members.map((member) => {
        const isSelected = selectedIds.includes(member.id);
        return (
          <TouchableOpacity
            key={member.id}
            style={styles.item}
            onPress={() => onToggle(member.id)}
            accessibilityLabel={`Filter by ${member.name}${isSelected ? ', selected' : ''}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
          >
            <MemberAvatar
              name={member.name}
              color={member.color}
              size="medium"
              selected={isSelected}
            />
            <Text
              style={[
                styles.name,
                isSelected && styles.nameSelected,
              ]}
              numberOfLines={1}
            >
              {member.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  item: {
    alignItems: 'center',
    marginRight: spacing.md,
    minWidth: touchTargetSize,
    minHeight: touchTargetSize,
  },
  name: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    maxWidth: 56,
    textAlign: 'center',
  },
  nameSelected: {
    color: colors.primary,
    fontWeight: '600',
  },
});

export default FamilyMemberFilter;
