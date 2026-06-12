import React from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { CalendarStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateEvent, deleteEvent, selectEventById } from '../../store/slices/eventSlice';
import MemberAvatar from '../../components/MemberAvatar';
import Button from '../../components/common/Button';
import LoadingIndicator from '../../components/LoadingIndicator';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { format } from 'date-fns';
import { resolveAttendee } from '../../utils/attendees';

type DetailNav = NativeStackNavigationProp<CalendarStackParamList>;
type DetailRoute = RouteProp<CalendarStackParamList, 'EventDetail'>;

export default function EventDetailScreen() {
  const navigation = useNavigation<DetailNav>();
  const route = useRoute<DetailRoute>();
  const dispatch = useAppDispatch();
  const { eventId } = route.params;

  const event = useAppSelector((state) => selectEventById(state, eventId));
  const members = useAppSelector((state) => state.family.members);
  const userDisplayName = useAppSelector((state) => state.auth.user?.displayName);
  const labels = useAppSelector((state) => state.labels.labels);
  const isLoading = useAppSelector((state) => state.events.isLoading);

  if (!event) {
    return <LoadingIndicator message="Loading event..." />;
  }

  const attendee = resolveAttendee(
    event.familyMemberId,
    members,
    userDisplayName,
    (event as { attendeeNameSnapshot?: string }).attendeeNameSnapshot,
  );
  const label = event.labelId ? labels.find((l) => l.id === event.labelId) : null;
  const startDate = new Date(event.startTime);
  const endDate = new Date(event.endTime);

  const handleCancel = () => {
    Alert.alert('Cancel Event', 'Are you sure you want to cancel this event?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Cancel Event',
        style: 'destructive',
        onPress: () => {
          dispatch(updateEvent({ eventId, data: { status: 'cancelled' } }));
          navigation.goBack();
        },
      },
    ]);
  };

  const handleDelete = () => {
    Alert.alert('Delete Event', 'This action cannot be undone. Delete this event?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          dispatch(deleteEvent(eventId));
          navigation.goBack();
        },
      },
    ]);
  };

  const isCancelled = event.status === 'cancelled';

  return (
    <ResponsiveContainer style={styles.container}>
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {isCancelled && (
        <View style={styles.cancelledBanner}>
          <Text style={styles.cancelledText}>CANCELLED</Text>
        </View>
      )}

      {/* Title */}
      <Text style={styles.title}>{event.title}</Text>

      {/* Member */}
      <View style={styles.row}>
        <MemberAvatar
          name={attendee.name}
          color={attendee.color}
          emoji={attendee.emoji}
          size="medium"
        />
        <View style={styles.rowText}>
          <Text style={styles.label}>For</Text>
          <Text style={styles.value}>{attendee.name}</Text>
        </View>
      </View>

      {/* Date & Time */}
      <View style={styles.section}>
        <Text style={styles.label}>Date</Text>
        <Text style={styles.value}>{format(startDate, 'EEEE, MMMM d, yyyy')}</Text>
      </View>

      <View style={styles.timeRow}>
        <View style={styles.timeBlock}>
          <Text style={styles.label}>Start</Text>
          <Text style={styles.value}>{format(startDate, 'h:mm a')}</Text>
        </View>
        <View style={styles.timeBlock}>
          <Text style={styles.label}>End</Text>
          <Text style={styles.value}>{format(endDate, 'h:mm a')}</Text>
        </View>
      </View>

      {/* Location */}
      {event.location && (
        <View style={styles.section}>
          <Text style={styles.label}>Location</Text>
          <Text style={styles.value}>{event.location}</Text>
        </View>
      )}

      {/* Notes */}
      {event.notes && (
        <View style={styles.section}>
          <Text style={styles.label}>Notes</Text>
          <Text style={styles.value}>{event.notes}</Text>
        </View>
      )}

      {/* For someone else */}
      {(event as { externalAttendee?: string }).externalAttendee && (
        <View style={styles.section}>
          <Text style={styles.label}>For someone else</Text>
          <Text style={styles.value}>{(event as { externalAttendee?: string }).externalAttendee}</Text>
        </View>
      )}

      {/* Things to bring */}
      {(event as { thingsToBring?: string }).thingsToBring && (
        <View style={styles.section}>
          <Text style={styles.label}>📋 Things to bring</Text>
          <Text style={styles.value}>{(event as { thingsToBring?: string }).thingsToBring}</Text>
        </View>
      )}

      {/* Label */}
      {label && (
        <View style={styles.section}>
          <Text style={styles.label}>Label</Text>
          <View style={[styles.labelChip, { backgroundColor: label.color + '20' }]}>
            <View style={[styles.labelDot, { backgroundColor: label.color }]} />
            <Text style={styles.labelName}>{label.name}</Text>
          </View>
        </View>
      )}

      {/* Authorship */}
      {(() => {
        const createdBy = (event as { createdBy?: string }).createdBy;
        if (!createdBy) return null;
        const author = members.find((m) => m.uid === createdBy);
        const name = author?.name ?? 'a removed member';
        return (
          <View style={styles.section}>
            <Text style={styles.label}>Added by</Text>
            <Text style={styles.value}>{author ? name : `${name}`}</Text>
          </View>
        );
      })()}

      {/* Actions */}
      {!isCancelled && (
        <View style={styles.actions}>
          <Button
            title="Edit"
            onPress={() => navigation.navigate('EditEvent', { eventId })}
            variant="outline"
            fullWidth
          />
          <View style={styles.actionSpacer} />
          <Button
            title="Cancel Event"
            onPress={handleCancel}
            variant="secondary"
            loading={isLoading}
            fullWidth
          />
          <View style={styles.actionSpacer} />
          <Button
            title="Delete"
            onPress={handleDelete}
            variant="text"
            loading={isLoading}
            fullWidth
          />
        </View>
      )}
    </ScrollView>
    </ResponsiveContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  cancelledBanner: { backgroundColor: '#FFEBEE', borderRadius: 8, padding: spacing.sm, alignItems: 'center', marginBottom: spacing.md },
  cancelledText: { fontSize: 14, fontWeight: '700', color: colors.error, letterSpacing: 1 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  rowText: { marginLeft: spacing.md },
  section: { marginBottom: spacing.lg },
  label: { fontSize: 12, fontWeight: '500', color: colors.textSecondary, marginBottom: spacing.xs, textTransform: 'uppercase', letterSpacing: 0.5 },
  value: { fontSize: 16, color: colors.text },
  timeRow: { flexDirection: 'row', marginBottom: spacing.lg },
  timeBlock: { flex: 1 },
  labelChip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 16 },
  labelDot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.xs },
  labelName: { fontSize: 14, fontWeight: '500', color: colors.text },
  actions: { marginTop: spacing.lg },
  actionSpacer: { height: spacing.sm },
});
