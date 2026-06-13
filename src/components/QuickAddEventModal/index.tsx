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
import { useTranslation } from 'react-i18next';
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
import { ATTENDEE_ALL, ATTENDEE_SELF } from '../../utils/constants';
import { resolveAttendee } from '../../utils/attendees';
import { QuickAddShoppingPanel } from './QuickAddShoppingPanel';

type QuickAddMode = 'appointment' | 'shop';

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
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const bp = useBreakpoint();
  const isWide = bp !== 'mobile';

  const userId = useAppSelector((state) => state.auth.user?.uid);
  const userDisplayName = useAppSelector((state) => state.auth.user?.displayName);
  const members = useAppSelector((state) => state.family.members);
  const presets = useAppSelector((state) => state.titlePresets.presets);

  const [mode, setMode] = useState<QuickAddMode>('appointment');
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [showAllMembers, setShowAllMembers] = useState(false);
  const [start, setStart] = useState<Date>(() => buildInitialStart(initialDate, initialStartTime));
  const [end, setEnd] = useState<Date>(() => {
    const s = buildInitialStart(initialDate, initialStartTime);
    return new Date(s.getTime() + 60 * 60 * 1000);
  });
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{ title?: string; member?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  // Reset whenever the modal opens. Defaults derive from latest props.
  useEffect(() => {
    if (!visible) return;
    setMode('appointment');
    setTitle('');
    setDetail('');
    setActivePresetId(null);
    setMemberId(ATTENDEE_SELF);
    setShowAllMembers(false);
    const s = buildInitialStart(initialDate, initialStartTime);
    setStart(s);
    setEnd(new Date(s.getTime() + 60 * 60 * 1000));
    setNotes('');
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

  const activePreset = useMemo(
    () => presets.find((p) => p.id === activePresetId) || null,
    [activePresetId, presets],
  );

  const handlePresetTap = (preset: { id: string; name: string }) => {
    setActivePresetId(preset.id);
    setTitle('');
    setErrors((e) => ({ ...e, title: undefined }));
  };

  const handleClearPreset = () => {
    setActivePresetId(null);
    setDetail('');
  };

  const handleTitleChange = (next: string) => {
    setTitle(next);
    if (next.trim()) setErrors((e) => ({ ...e, title: undefined }));
  };

  const handleDetailChange = (next: string) => {
    setDetail(next);
  };

  const finalizeTitle = (): string => {
    if (activePreset) {
      const d = detail.trim();
      return d ? `${activePreset.name} — ${d}` : activePreset.name;
    }
    return title.trim();
  };

  const handleStartChange = (next: Date) => {
    const duration = end.getTime() - start.getTime();
    setStart(next);
    if (duration > 0) setEnd(new Date(next.getTime() + duration));
  };

  const handleTimePreset = (minutes: number) => {
    setEnd(new Date(start.getTime() + minutes * 60 * 1000));
  };

  const validate = (cleanTitle: string): boolean => {
    const next: { title?: string; member?: string } = {};
    if (!cleanTitle) next.title = activePreset ? undefined : t('quickAddEvent.titleRequired');
    if (!memberId) next.member = t('quickAddEvent.pickMember');
    setErrors(next);
    return !next.title && !next.member;
  };

  const handleSave = async () => {
    const cleanTitle = finalizeTitle();
    if (!validate(cleanTitle) || !userId || !memberId) return;
    setSubmitting(true);
    try {
      const attendee = resolveAttendee(memberId, members, userDisplayName);
      await dispatch(
        createEvent({
          familyMemberId: memberId,
          attendeeNameSnapshot: attendee.name,
          title: cleanTitle,
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          notes: notes.trim() || undefined,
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
          accessibilityLabel={t('common.close')}
          accessibilityRole="button"
        />
        <View style={sheetStyle}>
          <View style={styles.modeToggle}>
            {([
              { key: 'appointment', label: t('quickAddEvent.modeAppointment') },
              { key: 'shop', label: t('quickAddEvent.modeShop') },
            ] as { key: QuickAddMode; label: string }[]).map((opt) => {
              const active = mode === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setMode(opt.key)}
                  style={[styles.modeBtn, active && styles.modeBtnActive]}
                  accessibilityRole="button"
                  accessibilityState={active ? { selected: true } : {}}
                >
                  <Text style={[styles.modeBtnText, active && styles.modeBtnTextActive]}>{opt.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {mode === 'shop' ? (
            <QuickAddShoppingPanel onClose={onClose} />
          ) : (
          <>
          <View style={styles.header}>
            <View style={styles.headerTopRow}>
              <Text style={styles.headerTitle}>{t('quickAddEvent.newAppointmentFor')}</Text>
              <Pressable
                onPress={onClose}
                style={({ hovered }: { hovered?: boolean }) => [
                  styles.closeBtn,
                  hovered && styles.closeBtnHover,
                ]}
                accessibilityLabel={t('common.close')}
                accessibilityRole="button"
              >
                <Text style={styles.closeText}>×</Text>
              </Pressable>
            </View>
            <View style={styles.headerChipsRow}>
              {[
                resolveAttendee(ATTENDEE_SELF, members, userDisplayName),
                ...(showAllMembers ? members : members.slice(0, MEMBER_VISIBLE_LIMIT)).map(
                  (m) => resolveAttendee(m.id, members, userDisplayName),
                ),
                resolveAttendee(ATTENDEE_ALL, members, userDisplayName),
              ].map((a) => {
                const active = memberId === a.id;
                return (
                  <Pressable
                    key={a.id}
                    onPress={() => {
                      setMemberId(a.id);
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
                    <MemberAvatar name={a.name} color={a.color} emoji={a.emoji} size="small" />
                    <Text
                      style={[styles.memberName, active && styles.memberNameActive]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {a.name}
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
                  accessibilityLabel={t('quickAddEvent.showMoreMembers', { count: members.length - MEMBER_VISIBLE_LIMIT })}
                >
                  <Text style={styles.memberMoreText}>
                    {t('quickAddEvent.showMoreMembers', { count: members.length - MEMBER_VISIBLE_LIMIT })}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            {presets.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>{t('quickAddEvent.quickTitles')}</Text>
                <View style={styles.chipsRow}>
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
                        <Text
                          style={[styles.chipText, active && styles.chipTextActive]}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          {p.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {activePreset ? (
              <View>
                <Text style={styles.sectionLabel}>{t('quickAddEvent.title')}</Text>
                <View style={styles.presetBar}>
                  <View style={styles.presetPill}>
                    <Text style={styles.presetPillText}>{activePreset.name}</Text>
                    <Pressable
                      onPress={handleClearPreset}
                      style={styles.presetClearBtn}
                      accessibilityRole="button"
                      accessibilityLabel={t('quickAddEvent.title')}
                      hitSlop={8}
                    >
                      <Text style={styles.presetClearText}>×</Text>
                    </Pressable>
                  </View>
                </View>
                <TextInput
                  label={t('quickAddEvent.detailOptional')}
                  value={detail}
                  onChangeText={handleDetailChange}
                  placeholder={t('quickAddEvent.detailPlaceholder')}
                  maxLength={80}
                  autoFocus
                />
              </View>
            ) : (
              <TextInput
                label={t('quickAddEvent.title')}
                value={title}
                onChangeText={handleTitleChange}
                error={errors.title}
                placeholder={t('quickAddEvent.titlePlaceholder')}
                maxLength={100}
                autoFocus
              />
            )}

            {errors.member ? <Text style={styles.errorText}>{errors.member}</Text> : null}

            <View style={styles.timeRow}>
              <View style={styles.timeCol}>
                <DateTimePicker mode="datetime" label={t('event.start')} value={start} onChange={handleStartChange} />
              </View>
              <View style={styles.timeCol}>
                <DateTimePicker mode="time" label={t('event.end')} value={end} onChange={setEnd} />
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
                  accessibilityLabel={preset.label}
                >
                  <Text style={styles.timePresetText}>{preset.label}</Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              label={t('event.notesOptional')}
              value={notes}
              onChangeText={setNotes}
              placeholder={t('event.notesPlaceholder')}
              multiline
              numberOfLines={3}
            />
          </ScrollView>

          <View style={styles.footer}>
            <Button title={t('common.cancel')} variant="text" onPress={onClose} />
            <View style={{ flex: 1 }} />
            <Button title={t('common.save')} onPress={handleSave} loading={submitting} disabled={submitting} />
          </View>
          </>
          )}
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
  modeToggle: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceVariant,
  },
  modeBtnActive: { backgroundColor: colors.primary },
  modeBtnText: { ...typography.subtitle2, color: colors.textSecondary },
  modeBtnTextActive: { color: colors.textOnPrimary },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  headerTitle: { ...typography.h3, color: colors.text, flex: 1 },
  headerChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    alignItems: 'center',
  },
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
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: 'transparent',
    maxWidth: '100%',
    flexShrink: 1,
  },
  chipHover: { backgroundColor: colors.surfaceHover, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
    maxWidth: 140,
  },
  chipTextActive: { color: colors.primary },
  presetBar: { flexDirection: 'row', marginBottom: spacing.xs },
  presetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
  },
  presetPillText: { ...typography.subtitle2, color: '#fff', fontWeight: '600' },
  presetClearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  presetClearText: { color: '#fff', fontSize: 14, lineHeight: 16, fontWeight: '700' },
  sectionLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs, marginTop: spacing.xs },
  emptyHint: { ...typography.body2, color: colors.textMuted, marginBottom: spacing.md },
  memberRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: 4,
    paddingRight: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: 'transparent',
    maxWidth: '100%',
    flexShrink: 1,
  },
  memberChipHover: { backgroundColor: colors.surfaceHover, borderColor: colors.border },
  memberChipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  memberChipMore: { paddingHorizontal: spacing.sm, paddingVertical: 6 },
  memberMoreText: { ...typography.caption, color: colors.primary, fontWeight: '600' },
  memberName: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
    maxWidth: 110,
    flexShrink: 1,
  },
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
