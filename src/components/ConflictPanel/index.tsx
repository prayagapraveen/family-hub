import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, touchTargetSize } from '../../theme/spacing';

interface ConflictInfo {
  id: string;
  memberName: string;
  memberColor: string;
  eventTitle: string;
  startTime: Date;
  endTime: Date;
  overlapType: 'full' | 'partial-start' | 'partial-end' | 'contains';
}

interface ConflictPanelProps {
  conflicts: ConflictInfo[];
  loading?: boolean;
}

const formatTime = (date: Date): string => {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  const displayMinutes = minutes.toString().padStart(2, '0');
  return `${displayHours}:${displayMinutes} ${ampm}`;
};

const overlapLabels: Record<string, string> = {
  full: 'Full overlap',
  'partial-start': 'Overlaps start',
  'partial-end': 'Overlaps end',
  contains: 'During event',
};

const ConflictPanel: React.FC<ConflictPanelProps> = ({
  conflicts,
  loading = false,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (conflicts.length === 0 && !loading) return null;

  const renderConflictItem = ({ item }: { item: ConflictInfo }) => (
    <View style={styles.conflictItem}>
      <View
        style={[styles.memberDot, { backgroundColor: item.memberColor }]}
      />
      <View style={styles.conflictDetails}>
        <Text style={styles.conflictMember}>{item.memberName}</Text>
        <Text style={styles.conflictTitle} numberOfLines={1}>
          {item.eventTitle}
        </Text>
        <Text style={styles.conflictTime}>
          {formatTime(item.startTime)} - {formatTime(item.endTime)}
        </Text>
        <Text style={styles.overlapType}>
          {overlapLabels[item.overlapType] || item.overlapType}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setExpanded(!expanded)}
        accessibilityLabel={`${conflicts.length} scheduling conflict${conflicts.length !== 1 ? 's' : ''}. Tap to ${expanded ? 'collapse' : 'expand'}`}
        accessibilityRole="button"
      >
        <View style={styles.headerLeft}>
          <View style={styles.warningIcon}>
            <Text style={styles.warningIconText}>!</Text>
          </View>
          <Text style={styles.headerText}>
            {conflicts.length} Conflict{conflicts.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <Text style={styles.chevron}>{expanded ? 'v' : '>'}</Text>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.content}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={colors.conflict} />
              <Text style={styles.loadingText}>Checking conflicts...</Text>
            </View>
          ) : (
            <FlatList
              data={conflicts}
              keyExtractor={(item) => item.id}
              renderItem={renderConflictItem}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.conflictBackground,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.conflict,
    marginVertical: spacing.sm,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    minHeight: touchTargetSize,
    backgroundColor: colors.conflict,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  warningIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.textOnPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  warningIconText: {
    color: colors.conflict,
    fontWeight: '700',
    fontSize: 14,
  },
  headerText: {
    ...typography.subtitle1,
    color: colors.textOnPrimary,
  },
  chevron: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    padding: spacing.md,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  loadingText: {
    ...typography.body2,
    color: colors.error,
    marginLeft: spacing.sm,
  },
  conflictItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
  },
  memberDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
    marginRight: spacing.sm,
  },
  conflictDetails: {
    flex: 1,
  },
  conflictMember: {
    ...typography.subtitle2,
    color: colors.text,
  },
  conflictTitle: {
    ...typography.body2,
    color: colors.text,
    marginTop: 2,
  },
  conflictTime: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  overlapType: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '600',
    marginTop: 2,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
  },
});

export default ConflictPanel;
