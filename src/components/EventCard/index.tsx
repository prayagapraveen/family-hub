import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, touchTargetSize } from '../../theme/spacing';

// Local type definition (types branch is separate)
interface FamilyEvent {
  id: string;
  title: string;
  startTime: Date;
  endTime: Date;
  location?: string;
  notes?: string;
}

interface EventCardProps {
  event: FamilyEvent;
  memberName: string;
  memberColor: string;
  onPress?: () => void;
  showConflict?: boolean;
}

const formatTime = (date: Date): string => {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  const displayMinutes = minutes.toString().padStart(2, '0');
  return `${displayHours}:${displayMinutes} ${ampm}`;
};

const EventCard: React.FC<EventCardProps> = React.memo(
  ({ event, memberName, memberColor, onPress, showConflict = false }) => {
    const timeRange = `${formatTime(event.startTime)} - ${formatTime(event.endTime)}`;

    const accessLabel = [
      event.title,
      `by ${memberName}`,
      timeRange,
      event.location ? `at ${event.location}` : '',
      showConflict ? 'has scheduling conflict' : '',
    ]
      .filter(Boolean)
      .join(', ');

    return (
      <TouchableOpacity
        style={[
          styles.container,
          { borderLeftColor: memberColor },
          showConflict && styles.conflictContainer,
        ]}
        onPress={onPress}
        activeOpacity={onPress ? 0.7 : 1}
        disabled={!onPress}
        accessibilityLabel={accessLabel}
        accessibilityRole="button"
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={1}>
              {event.title}
            </Text>
            {showConflict && (
              <View style={styles.conflictBadge}>
                <Text style={styles.conflictBadgeText}>!</Text>
              </View>
            )}
          </View>
          <Text style={styles.time}>{timeRange}</Text>
          <Text style={[styles.member, { color: memberColor }]}>
            {memberName}
          </Text>
          {event.location ? (
            <Text style={styles.location} numberOfLines={1}>
              {event.location}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  },
);

EventCard.displayName = 'EventCard';

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderLeftWidth: 4,
    borderRadius: borderRadius.md,
    marginVertical: spacing.xs,
    minHeight: touchTargetSize,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  conflictContainer: {
    backgroundColor: colors.conflictBackground,
  },
  content: {
    padding: spacing.sm + 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...typography.subtitle1,
    color: colors.text,
    flex: 1,
  },
  time: {
    ...typography.body2,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  member: {
    ...typography.caption,
    marginTop: spacing.xs,
    fontWeight: '600',
  },
  location: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  conflictBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.conflict,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  conflictBadgeText: {
    color: colors.textOnPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
});

export default EventCard;
