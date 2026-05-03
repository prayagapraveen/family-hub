import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { createEvent } from '../../store/slices/eventSlice';
import { fetchTitlePresets } from '../../store/slices/titlePresetsSlice';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import TextInput from '../common/TextInput';
import Button from '../common/Button';
import MemberAvatar from '../MemberAvatar';
import DateTimePicker from '../DateTimePicker';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

interface QuickAddEventModalProps {
  visible: boolean;
  onClose: () => void;
  initialDate?: string; // YYYY-MM-DD
  initialStartTime?: Date;
}

const roundUpToHalfHour = (d: Date): Date => {
  const out = new Date(d);
  out.setSeconds(0, 0);
  const m = out.getMinutes();
  const next = m % 30 === 0 ? m : m + (30 - (m % 30));
  out.setMinutes(next);
  return out;
};

const buildInitialStart = (initialDate?: string, initialStartTime?: Date): Date => {
  if (initialStartTime) return initialStartTime;
  if (initialDate) {
    const [y, mo, d] = initialDate.split('-').map(Number);
    const now = new Date();
    return roundUpToHalfHour(new Date(y, mo - 1, d, now.getHours(), now.getMinutes()));
  }
  return roundUpToHalfHour(new Date());
};

const TIME_PRESETS: { label: string; minutes: number }[] = [
  { label: '+30m', minutes: 30 },
  { label: '+1h', minutes: 60 },
  { label: '+2h', minutes: 120 },
  { label: '+3h', minutes: 180 },
];

const MEMBER_VISIBLE_LIMIT = 12;

export function QuickAddEventModal({
  visible,
  onClose,
  initialDate,
  initialStartTime,
}: QuickAddEventModalProps) {
  const dispatch = useAppDispatch();
  const bp = useBreakpoint();
  const isWide = bp !== 'mobile';

  const userId = useAppSelector((state) => state.auth.user?.uid);
  const members = useAppSelector((state) => state.family.members);
  const presets = useAppSelector((state) => state.titlePresets.presets);

  const [title, setTitle] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [externalAttendee, setExternalAttendee] = useState('');
  const [showAllMembers, setShowAllMembers] = useState(false);
  const [start, setStart] = useState<Date>(() => buildInitialStart(initialDate, initialStartTime));
  const [end, setEnd] = useState<Date>(() => {
    const s = buildInitialStart(initialDate, initialStartTime);
    return new Date(s.getTime() + 60 * 60 * 1000);
  });
  const [notes, setNotes] = useState('');
  const [thingsToBring, setThingsToBring] = useState('');
  const [errors, setErrors] = useState<{ title?: string; member?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  // Reset whenever the modal opens. Defaults derive from latest props.
  useEffect(() => {
    if (!visible) return;
    setTitle('');
    setActivePresetId(null);
    setMemberId(members[0]?.id ?? null);
    setExternalAttendee('');
    setShowAllMembers(false);
    const s = buildInitialStart(initialDate, initialStartTime);
    setStart(s);
    setEnd(new Date(s.getTime() + 60 * 60 * 1000));
    setNotes('');
    setThingsToBring('');
    setErrors({});
    if (userId && presets.length === 0) {
      dispatch(fetchTitlePresets(userId));
    }
    // Web body-scroll lock + ESC-to-close
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', onKey);
      return () => {
        document.body.style.overflow = prev;
        window.removeEventListener('keydown', onKey);
      };
    }
  }, [visible, initialDate, initialStartTime, members, presets.length, userId, dispatch, onClose]);

  const handlePresetTap = (preset: { id: string; name: string }) => {
    setTitle(preset.name);
    setActivePresetId(preset.id);
  };

  const handleTitleChange = (next: string) => {
    setTitle(next);
    setActivePresetId(null);
    if (next.trim()) setErrors((e) => ({ ...e, title: undefined }));
  };

  const handleStartChange = (next: Date) => {
    const duration = end.getTime() - start.getTime();
    setStart(next);
    if (duration > 0) setEnd(new Date(next.getTime() + duration));
  };

  const handleTimePreset = (minutes: number) => {
    setEnd(new Date(start.getTime() + minutes * 60 * 1000));
  };

  const validate = (): boolean => {
    const next: { title?: string; member?: string } = {};
    if (!title.trim()) next.title = 'Title is required';
    if (!memberId) next.member = 'Pick who this is for';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || !userId || !memberId) return;
    setSubmitting(true);
    try {
      await dispatch(
        createEvent({
          userId,
          familyMemberId: memberId,
          title: title.trim(),
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          notes: notes.trim() || undefined,
          thingsToBring: thingsToBring.trim() || undefined,
          externalAttendee: externalAttendee.trim() || undefined,
          recurrence: { type: 'none', interval: 1 },
          status: 'active',
        }),
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const sheetStyle = useMemo(
    () => [styles.sheet, isWide ? styles.sheetDesktop : styles.sheetMobile],
    [isWide],
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.outer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close"
          accessibilityRole="button"
        />
        <View style={sheetStyle}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>New appointment</Text>
            <Pressable
              onPress={onClose}
              style={({ hovered }: { hovered?: boolean }) => [
                styles.closeBtn,
                hovered && styles.closeBtnHover,
              ]}
              accessibilityLabel="Close modal"
              accessibilityRole="button"
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            {presets.length > 0 ? (
              <View style={styles.section}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsRow}
                >
                  {presets.map((p) => {
                    const active = activePresetId === p.id;
                    return (
                      <Pressable
                        key={p.id}
                        onPress={() => handlePresetTap(p)}
                        style={({ hovered }: { hovered?: boolean }) => [
                          styles.chip,
                          active && styles.chipActive,
                          hovered && !active && styles.chipHover,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={active ? { selected: true } : {}}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {p.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            <TextInput
              label="Title"
              value={title}
              onChangeText={handleTitleChange}
              error={errors.title}
              placeholder="What is this for?"
              maxLength={100}
              autoFocus
            />

            <Text style={styles.sectionLabel}>Who is it for?</Text>
            {members.length === 0 ? (
              <Text style={styles.emptyHint}>Add a family member first.</Text>
            ) : (
              <>
                <View style={styles.memberRow}>
                  {(showAllMembers ? members : members.slice(0, MEMBER_VISIBLE_LIMIT)).map((m) => {
                    const active = memberId === m.id;
                    return (
                      <Pressable
                        key={m.id}
                        onPress={() => {
                          setMemberId(m.id);
                          setErrors((e) => ({ ...e, member: undefined }));
                        }}
                        style={({ hovered }: { hovered?: boolean }) => [
                          styles.memberChip,
                          active && styles.memberChipActive,
                          hovered && !active && styles.memberChipHover,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={active ? { selected: true } : {}}
                      >
                        <MemberAvatar name={m.name} color={m.avatarColor} emoji={m.emoji} size="small" />
                        <Text style={[styles.memberName, active && styles.memberNameActive]}>
                          {m.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                  {!showAllMembers && members.length > MEMBER_VISIBLE_LIMIT ? (
                    <Pressable
                      onPress={() => setShowAllMembers(true)}
                      style={({ hovered }: { hovered?: boolean }) => [
                        styles.memberChip,
                        styles.memberChipMore,
                        hovered && styles.memberChipHover,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Show ${members.length - MEMBER_VISIBLE_LIMIT} more members`}
                    >
                      <Text style={styles.memberMoreText}>
                        +{members.length - MEMBER_VISIBLE_LIMIT} more
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
                {errors.member ? <Text style={styles.errorText}>{errors.member}</Text> : null}
              </>
            )}

            <TextInput
              label="For someone else (optional)"
              value={externalAttendee}
              onChangeText={setExternalAttendee}
              placeholder="e.g. helping John move"
              maxLength={80}
            />

            <View style={styles.timeRow}>
              <View style={styles.timeCol}>
                <DateTimePicker mode="datetime" label="Start" value={start} onChange={handleStartChange} />
              </View>
              <View style={styles.timeCol}>
                <DateTimePicker mode="time" label="End" value={end} onChange={setEnd} />
              </View>
            </View>

            <View style={styles.timePresetsRow}>
              {TIME_PRESETS.map((preset) => (
                <Pressable
                  key={preset.label}
                  onPress={() => handleTimePreset(preset.minutes)}
                  style={({ hovered }: { hovered?: boolean }) => [
                    styles.timePresetBtn,
                    hovered && styles.timePresetHover,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Set duration ${preset.label}`}
                >
                  <Text style={styles.timePresetText}>{preset.label}</Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              label="Note (optional)"
              value={notes}
              onChangeText={setNotes}
              placeholder="Anything to remember?"
              multiline
              numberOfLines={2}
            />

            <TextInput
              label="Things to bring (optional)"
              value={thingsToBring}
              onChangeText={setThingsToBring}
              placeholder="e.g. soccer cleats, water bottle"
              multiline
              numberOfLines={2}
            />
          </ScrollView>

          <View style={styles.footer}>
            <Button title="Cancel" variant="text" onPress={onClose} />
            <View style={{ flex: 1 }} />
            <Button title="Save" onPress={handleSave} loading={submitting} disabled={submitting} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1 },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  sheet: {
    backgroundColor: colors.surface,
    overflow: 'hidden',
    ...shadows.lg,
  },
  sheetMobile: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '92%',
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
  },
  sheetDesktop: {
    alignSelf: 'center',
    marginTop: 'auto',
    marginBottom: 'auto',
    width: 480,
    maxHeight: '85%',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerTitle: { ...typography.h3, color: colors.text, flex: 1 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnHover: { backgroundColor: colors.surfaceVariant },
  closeText: { fontSize: 24, fontWeight: '500', color: colors.textMuted },
  body: { flexGrow: 0 },
  bodyContent: { padding: spacing.lg, gap: spacing.xs },
  section: { marginBottom: spacing.md },
  chipsRow: { gap: spacing.xs, paddingRight: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipHover: { backgroundColor: colors.surfaceHover, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  chipText: { ...typography.subtitle2, color: colors.textSecondary },
  chipTextActive: { color: colors.primary },
  sectionLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs, marginTop: spacing.xs },
  emptyHint: { ...typography.body2, color: colors.textMuted, marginBottom: spacing.md },
  memberRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  memberChipHover: { backgroundColor: colors.surfaceHover, borderColor: colors.border },
  memberChipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  memberChipMore: { paddingHorizontal: spacing.md, paddingVertical: 8 },
  memberMoreText: { ...typography.subtitle2, color: colors.primary },
  memberName: { ...typography.subtitle2, color: colors.textSecondary, paddingRight: spacing.xs },
  memberNameActive: { color: colors.primary },
  errorText: { ...typography.caption, color: colors.error, marginBottom: spacing.sm },
  timeRow: { flexDirection: 'row', gap: spacing.sm },
  timeCol: { flex: 1 },
  timePresetsRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.md, marginTop: -spacing.xs },
  timePresetBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  timePresetHover: { backgroundColor: colors.surfaceHover, borderColor: colors.border },
  timePresetText: { ...typography.caption, color: colors.text, fontWeight: '600' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    gap: spacing.sm,
  },
});
