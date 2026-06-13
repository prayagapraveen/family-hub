import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, Modal } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { CalendarStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { createEvent, updateEvent, selectEventById } from '../../store/slices/eventSlice';
import { selectMemberNameMap } from '../../store/slices/familySlice';
import { detectConflicts } from '../../utils/conflictDetection';
import { validateEventTitle } from '../../utils/validation';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import DateTimePicker from '../../components/DateTimePicker';
import MemberAvatar from '../../components/MemberAvatar';
import LabelChip from '../../components/LabelChip';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { ATTENDEE_ALL, ATTENDEE_SELF } from '../../utils/constants';
import { resolveAttendee } from '../../utils/attendees';

export default function CreateEditEventScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<CalendarStackParamList, 'CreateEvent' | 'EditEvent'>>();
  const dispatch = useAppDispatch();

  const isEditMode = route.name === 'EditEvent';
  const eventId = isEditMode ? (route.params as { eventId: string }).eventId : null;
  const initialDate = !isEditMode ? (route.params as { date?: string })?.date : undefined;

  const existingEvent = useAppSelector((state) =>
    eventId ? selectEventById(state, eventId) : undefined,
  );
  const user = useAppSelector((state) => state.auth.user);
  const members = useAppSelector((state) => state.family.members);
  const labels = useAppSelector((state) => state.labels.labels);
  const allEvents = useAppSelector((state) => state.events.events);
  const memberNameMap = useAppSelector(selectMemberNameMap);
  const isLoading = useAppSelector((state) => state.events.isLoading);
  const selectedDate = useAppSelector((state) => state.calendar.selectedDate);

  const defaultDate = initialDate || selectedDate || new Date().toISOString().split('T')[0];
  const defaultStart = new Date(`${defaultDate}T09:00:00`);
  const defaultEnd = new Date(`${defaultDate}T10:00:00`);

  const userDisplayName = user?.displayName;
  const [title, setTitle] = useState(existingEvent?.title || '');
  const [selectedMemberId, setSelectedMemberId] = useState(
    existingEvent?.familyMemberId || ATTENDEE_SELF,
  );
  const [startTime, setStartTime] = useState(existingEvent ? new Date(existingEvent.startTime) : defaultStart);
  const [endTime, setEndTime] = useState(existingEvent ? new Date(existingEvent.endTime) : defaultEnd);
  const [location, setLocation] = useState(existingEvent?.location || '');
  const [notes, setNotes] = useState(() => {
    const n = existingEvent?.notes?.trim() || '';
    const t = (existingEvent as { thingsToBring?: string } | undefined)?.thingsToBring?.trim() || '';
    const x = (existingEvent as { externalAttendee?: string } | undefined)?.externalAttendee?.trim() || '';
    const parts = [
      x ? `For: ${x}` : '',
      n,
      t ? `Bring: ${t}` : '',
    ].filter(Boolean);
    return parts.join('\n\n');
  });
  const [selectedLabelId, setSelectedLabelId] = useState(existingEvent?.labelId || '');
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  // Conflict detection
  const conflicts = useMemo(() => {
    if (!selectedMemberId || !startTime || !endTime) return [];
    const eventsArray = Object.values(allEvents).filter(
      (e) => e.status !== 'cancelled' && (!isEditMode || e.id !== eventId),
    );
    return detectConflicts(
      { startTime: startTime.toISOString(), endTime: endTime.toISOString(), familyMemberId: selectedMemberId },
      eventsArray as any,
      memberNameMap,
    );
  }, [selectedMemberId, startTime, endTime, allEvents, memberNameMap, isEditMode, eventId]);

  const handleSave = async () => {
    const newErrors: Record<string, string | null> = {};
    newErrors.title = validateEventTitle(title);
    if (!selectedMemberId) newErrors.member = t('event.selectMember');
    if (endTime <= startTime) newErrors.time = t('event.endAfterStart');
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    const attendeeForSnapshot = selectedMemberId
      ? resolveAttendee(selectedMemberId, members, userDisplayName)
      : null;
    const eventData = {
      familyMemberId: selectedMemberId,
      attendeeNameSnapshot: attendeeForSnapshot?.name,
      title: title.trim(),
      location: location.trim() || undefined,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      notes: notes.trim() || undefined,
      thingsToBring: undefined,
      externalAttendee: undefined,
      labelId: selectedLabelId || undefined,
      status: 'active',
      recurrence: { type: 'none', interval: 1 },
    };

    if (isEditMode && eventId) {
      await dispatch(updateEvent({ eventId, data: eventData }));
    } else {
      await dispatch(createEvent(eventData));
    }
    navigation.goBack();
  };

  const selectedAttendee = selectedMemberId
    ? resolveAttendee(selectedMemberId, members, userDisplayName)
    : null;

  const meOption = { id: ATTENDEE_SELF, name: userDisplayName?.trim() || t('event.me'), emoji: '🙋', color: colors.primary, relationship: 'me' };
  const allOption = { id: ATTENDEE_ALL, name: t('event.everyone'), emoji: '👪', color: colors.secondary, relationship: 'all' };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ResponsiveContainer>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Title */}
        <TextInput
          label={t('event.eventTitle')}
          value={title}
          onChangeText={setTitle}
          error={errors.title}
          maxLength={100}
          returnKeyType="next"
        />

        {/* Who is it for */}
        <Text style={styles.fieldLabel}>{t('event.whoFor')}</Text>
        <TouchableOpacity
          style={[styles.picker, errors.member ? styles.pickerError : null]}
          onPress={() => setShowMemberPicker(true)}
          accessibilityLabel={t('event.whoFor')}
        >
          {selectedAttendee ? (
            <View style={styles.selectedMember}>
              <MemberAvatar name={selectedAttendee.name} color={selectedAttendee.color} emoji={selectedAttendee.emoji} size="small" />
              <Text style={styles.pickerText}>{selectedAttendee.name}</Text>
            </View>
          ) : (
            <Text style={styles.placeholderText}>{t('event.selectSomeone')}</Text>
          )}
        </TouchableOpacity>
        {errors.member && <Text style={styles.errorText}>{errors.member}</Text>}

        {/* Member picker modal */}
        <Modal visible={showMemberPicker} transparent animationType="fade" onRequestClose={() => setShowMemberPicker(false)}>
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowMemberPicker(false)}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>{t('event.whoFor')}</Text>
              <TouchableOpacity
                key={meOption.id}
                style={[styles.memberOption, meOption.id === selectedMemberId && styles.memberSelected]}
                onPress={() => { setSelectedMemberId(meOption.id); setShowMemberPicker(false); }}
              >
                <MemberAvatar name={meOption.name} color={meOption.color} emoji={meOption.emoji} size="small" />
                <Text style={styles.memberOptionText}>{meOption.name}</Text>
                <Text style={styles.memberRelation}>{meOption.relationship}</Text>
              </TouchableOpacity>
              {members.map((member) => (
                <TouchableOpacity
                  key={member.id}
                  style={[styles.memberOption, member.id === selectedMemberId && styles.memberSelected]}
                  onPress={() => { setSelectedMemberId(member.id); setShowMemberPicker(false); }}
                >
                  <MemberAvatar name={member.name} color={member.avatarColor} emoji={member.emoji} size="small" />
                  <Text style={styles.memberOptionText}>{member.name}</Text>
                  <Text style={styles.memberRelation}>{member.relationship}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                key={allOption.id}
                style={[styles.memberOption, allOption.id === selectedMemberId && styles.memberSelected]}
                onPress={() => { setSelectedMemberId(allOption.id); setShowMemberPicker(false); }}
              >
                <MemberAvatar name={allOption.name} color={allOption.color} emoji={allOption.emoji} size="small" />
                <Text style={styles.memberOptionText}>{allOption.name}</Text>
                <Text style={styles.memberRelation}>{allOption.relationship}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Date/Time */}
        <DateTimePicker mode="datetime" value={startTime} onChange={setStartTime} label={t('event.start')} />
        <DateTimePicker mode="datetime" value={endTime} onChange={setEndTime} label={t('event.end')} minimumDate={startTime} />
        {errors.time && <Text style={styles.errorText}>{errors.time}</Text>}

        {/* Location */}
        <TextInput label={t('event.locationOptional')} value={location} onChangeText={setLocation} returnKeyType="next" />

        {/* Notes */}
        <TextInput
          label={t('event.notesOptional')}
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
          placeholder={t('event.notesPlaceholder')}
        />

        {/* Labels */}
        {labels.length > 0 && (
          <View style={styles.labelsSection}>
            <Text style={styles.fieldLabel}>{t('event.label')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {labels.map((label) => (
                <TouchableOpacity
                  key={label.id}
                  onPress={() => setSelectedLabelId(selectedLabelId === label.id ? '' : label.id)}
                  style={styles.labelChipWrap}
                >
                  <LabelChip label={{ name: label.name, color: label.color }} selected={selectedLabelId === label.id} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Conflicts */}
        {conflicts.length > 0 && (
          <View style={styles.conflictSection}>
            <Text style={styles.conflictTitle}>{t('event.conflicts')}</Text>
            {conflicts.map((c, i) => (
              <View key={i} style={styles.conflictCard}>
                <Text style={styles.conflictMember}>{c.memberName}</Text>
                <Text style={styles.conflictEvent}>{c.conflictingEvent.title}</Text>
                <Text style={styles.conflictTime}>
                  {new Date(c.conflictingEvent.startTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                  {' - '}
                  {new Date(c.conflictingEvent.endTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                </Text>
                <Text style={styles.conflictType}>{c.overlapType}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Save */}
        <View style={styles.saveSection}>
          <Button
            title={isEditMode ? t('event.updateEvent') : t('event.createEvent')}
            onPress={handleSave}
            loading={isLoading}
            disabled={isLoading}
            fullWidth
          />
        </View>
      </ScrollView>
      </ResponsiveContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  fieldLabel: { fontSize: 12, fontWeight: '500', color: colors.textSecondary, marginBottom: spacing.xs },
  picker: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.md, minHeight: 48, justifyContent: 'center', marginBottom: spacing.md, backgroundColor: colors.surface },
  pickerError: { borderColor: colors.error },
  selectedMember: { flexDirection: 'row', alignItems: 'center' },
  pickerText: { fontSize: 16, color: colors.text, marginLeft: spacing.sm },
  placeholderText: { fontSize: 16, color: colors.textDisabled },
  errorText: { fontSize: 12, color: colors.error, marginTop: -spacing.sm, marginBottom: spacing.sm },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  modalContent: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.lg, width: '100%', maxWidth: 340 },
  modalTitle: { fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: spacing.md },
  memberOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, borderRadius: 8, marginBottom: spacing.xs },
  memberSelected: { backgroundColor: colors.primaryLight + '20' },
  memberOptionText: { fontSize: 16, color: colors.text, marginLeft: spacing.sm, flex: 1 },
  memberRelation: { fontSize: 12, color: colors.textSecondary, textTransform: 'capitalize' },
  labelsSection: { marginBottom: spacing.md },
  labelChipWrap: { marginRight: spacing.xs },
  conflictSection: { backgroundColor: '#FFF3E0', borderRadius: 8, padding: spacing.md, marginBottom: spacing.md },
  conflictTitle: { fontSize: 14, fontWeight: '600', color: '#E65100', marginBottom: spacing.sm },
  conflictCard: { backgroundColor: '#FFF', borderRadius: 6, padding: spacing.sm, marginBottom: spacing.xs },
  conflictMember: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  conflictEvent: { fontSize: 14, fontWeight: '500', color: colors.text },
  conflictTime: { fontSize: 12, color: colors.textSecondary },
  conflictType: { fontSize: 11, color: '#E65100', textTransform: 'uppercase', fontWeight: '600', marginTop: 2 },
  saveSection: { marginTop: spacing.md },
});
