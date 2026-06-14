import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput as RNTextInput, Platform, KeyboardAvoidingView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { CalendarStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId, selectMembers } from '../../store/slices/familySlice';
import { selectPickups, addPickup, updatePickup } from '../../store/slices/pickupSlice';
import { PICKUP_DIRECTIONS, type PickupDirection, type PickupLocation } from '../../types/pickup';
import { parseMapLink, locationLabel } from '../../utils/mapLink';
import { PICKUP_TEMPLATES, recentLocations } from '../../utils/pickupTemplates';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import MemberAvatar from '../../components/MemberAvatar';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Rt = RouteProp<CalendarStackParamList, 'AddEditPickup'>;
const REMINDER_CHOICES = [null, 15, 30, 60];

const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress} accessibilityRole="button" accessibilityState={active ? { selected: true } : {}}>
    <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
  </Pressable>
);

export default function AddEditPickupScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute<Rt>();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((s) => s.auth.user?.uid);
  const members = useAppSelector(selectMembers);
  const labels = useAppSelector((s) => s.labels.labels);
  const pickups = useAppSelector(selectPickups);

  const pickupId = route.params?.pickupId;
  const templateKey = route.params?.template;
  const existing = useMemo(() => pickups.find((p) => p.id === pickupId), [pickups, pickupId]);
  const template = templateKey ? PICKUP_TEMPLATES.find((x) => x.key === templateKey) : undefined;
  const isEdit = Boolean(existing);

  const myMemberId = members.find((m) => m.uid && m.uid === currentUid)?.id ?? '';

  const [name, setName] = useState(existing?.name ?? (template ? t(template.nameKey, { defaultValue: template.name }) : ''));
  const [date, setDate] = useState(existing?.date ?? new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(existing?.time ?? '');
  const [direction, setDirection] = useState<PickupDirection>(existing?.direction ?? template?.direction ?? 'pickup');
  const [assigneeMemberId, setAssigneeMemberId] = useState(existing?.assigneeMemberId ?? myMemberId);
  const [subjectMemberId, setSubjectMemberId] = useState<string | null>(existing?.subjectMemberId ?? null);
  const [subjectText, setSubjectText] = useState(existing?.subjectText ?? '');
  const [labelId, setLabelId] = useState<string | null>(existing?.labelId ?? null);
  const [reminderMinutes, setReminderMinutes] = useState<number | null>(existing?.reminderMinutes ?? null);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [locName, setLocName] = useState(existing?.location?.name ?? '');
  const [locAddress, setLocAddress] = useState(existing?.location?.address ?? '');
  const [locLink, setLocLink] = useState(existing?.location?.mapLink ?? '');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    existing?.location?.lat != null && existing?.location?.lng != null
      ? { lat: existing.location.lat, lng: existing.location.lng }
      : null,
  );
  const [error, setError] = useState<string | null>(null);

  const recents = useMemo(() => recentLocations(pickups), [pickups]);

  const onLinkChange = (v: string) => {
    setLocLink(v);
    const parsed = parseMapLink(v);
    setCoords(parsed && parsed.lat != null && parsed.lng != null ? { lat: parsed.lat, lng: parsed.lng } : null);
  };

  const applyRecent = (loc: PickupLocation) => {
    setLocName(loc.name ?? '');
    setLocAddress(loc.address ?? '');
    setLocLink(loc.mapLink ?? '');
    setCoords(loc.lat != null && loc.lng != null ? { lat: loc.lat, lng: loc.lng } : null);
  };

  const buildLocation = (): PickupLocation | null => {
    const loc: PickupLocation = {};
    if (locName.trim()) loc.name = locName.trim();
    if (locAddress.trim()) loc.address = locAddress.trim();
    if (locLink.trim()) loc.mapLink = locLink.trim();
    if (coords) {
      loc.lat = coords.lat;
      loc.lng = coords.lng;
    }
    return Object.keys(loc).length ? loc : null;
  };

  const save = () => {
    if (!familyId || !currentUid) return;
    if (!name.trim()) return setError(t('pickups.nameRequired'));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError(t('pickups.dateRequired'));
    if (!assigneeMemberId) return setError(t('pickups.assigneeRequired'));
    const input = {
      name: name.trim(),
      date,
      time: time.trim() || null,
      direction,
      assigneeMemberId,
      subjectMemberId,
      subjectText: subjectText.trim() || null,
      labelId,
      location: buildLocation(),
      reminderMinutes,
      notes: notes.trim() || null,
    };
    if (isEdit && existing) dispatch(updatePickup({ familyId, pickupId: existing.id, data: input, byUid: currentUid }));
    else dispatch(addPickup({ familyId, byUid: currentUid, input }));
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ResponsiveContainer>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TextInput label={t('pickups.name')} value={name} onChangeText={setName} error={error} maxLength={80} autoFocus placeholder={t('pickups.namePlaceholder')} />

          <Text style={styles.label}>{t('pickups.directionLabel')}</Text>
          <View style={styles.chipWrap}>
            {PICKUP_DIRECTIONS.map((d) => <Chip key={d} label={t(`pickups.dir_${d}`)} active={direction === d} onPress={() => setDirection(d)} />)}
          </View>

          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={styles.label}>{t('pickups.date')}</Text>
              <RNTextInput style={styles.input} value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textDisabled} {...(Platform.OS === 'web' ? ({ type: 'date' } as object) : {})} />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>{t('pickups.time')}</Text>
              <RNTextInput style={styles.input} value={time} onChangeText={setTime} placeholder="HH:MM" placeholderTextColor={colors.textDisabled} {...(Platform.OS === 'web' ? ({ type: 'time' } as object) : {})} />
            </View>
          </View>

          <Text style={styles.label}>{t('pickups.assignee')}</Text>
          <View style={styles.chipWrap}>
            {members.map((m) => (
              <Pressable key={m.id} style={[styles.memberChip, assigneeMemberId === m.id && styles.chipActive]} onPress={() => setAssigneeMemberId(m.id)}>
                <MemberAvatar name={m.name} color={m.avatarColor} emoji={m.emoji} size="small" />
                <Text style={[styles.chipText, assigneeMemberId === m.id && styles.chipTextActive]}>{m.name}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>{t('pickups.subject')}</Text>
          <View style={styles.chipWrap}>
            <Chip label={t('pickups.subjectNone')} active={subjectMemberId === null && !subjectText} onPress={() => { setSubjectMemberId(null); setSubjectText(''); }} />
            {members.map((m) => (
              <Pressable key={m.id} style={[styles.memberChip, subjectMemberId === m.id && styles.chipActive]} onPress={() => { setSubjectMemberId(m.id); setSubjectText(''); }}>
                <MemberAvatar name={m.name} color={m.avatarColor} emoji={m.emoji} size="small" />
                <Text style={[styles.chipText, subjectMemberId === m.id && styles.chipTextActive]}>{m.name}</Text>
              </Pressable>
            ))}
          </View>
          <RNTextInput style={styles.input} value={subjectText} onChangeText={(v) => { setSubjectText(v); if (v) setSubjectMemberId(null); }} placeholder={t('pickups.subjectTextPlaceholder')} placeholderTextColor={colors.textDisabled} />

          {/* Location */}
          <Text style={styles.label}>{t('pickups.location')}</Text>
          <RNTextInput style={styles.input} value={locName} onChangeText={setLocName} placeholder={t('pickups.locNamePlaceholder')} placeholderTextColor={colors.textDisabled} />
          <RNTextInput style={[styles.input, styles.mt]} value={locAddress} onChangeText={setLocAddress} placeholder={t('pickups.locAddressPlaceholder')} placeholderTextColor={colors.textDisabled} />
          <RNTextInput style={[styles.input, styles.mt]} value={locLink} onChangeText={onLinkChange} placeholder={t('pickups.locLinkPlaceholder')} placeholderTextColor={colors.textDisabled} autoCapitalize="none" />
          {coords ? <Text style={styles.coordsHint}>📍 {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</Text> : null}
          {recents.length > 0 ? (
            <View style={styles.chipWrap}>
              {recents.map((loc, i) => (
                <Pressable key={i} style={styles.recentChip} onPress={() => applyRecent(loc)}>
                  <Text style={styles.recentText} numberOfLines={1}>📍 {locationLabel(loc)}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {labels.length > 0 ? (
            <>
              <Text style={styles.label}>{t('event.label')}</Text>
              <View style={styles.chipWrap}>
                <Chip label={t('pickups.subjectNone')} active={labelId === null} onPress={() => setLabelId(null)} />
                {labels.map((l) => <Chip key={l.id} label={l.name} active={labelId === l.id} onPress={() => setLabelId(labelId === l.id ? null : l.id)} />)}
              </View>
            </>
          ) : null}

          <Text style={styles.label}>{t('pickups.reminder')}</Text>
          <View style={styles.chipWrap}>
            {REMINDER_CHOICES.map((m) => (
              <Chip key={String(m)} label={m == null ? t('pickups.reminderNone') : t('pickups.reminderMin', { count: m })} active={reminderMinutes === m} onPress={() => setReminderMinutes(m)} />
            ))}
          </View>
          <Text style={styles.reminderNote}>{t('pickups.reminderNote')}</Text>

          <TextInput label={t('event.notesOptional')} value={notes} onChangeText={setNotes} multiline numberOfLines={3} />

          <View style={styles.saveRow}>
            <Button title={isEdit ? t('common.save') : t('pickups.addPickup')} onPress={save} fullWidth />
          </View>
        </ScrollView>
      </ResponsiveContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  label: { ...typography.label, color: colors.textSecondary, marginTop: spacing.md, marginBottom: spacing.xs },
  mt: { marginTop: spacing.xs },
  input: { ...typography.body1, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, paddingVertical: 12, color: colors.text, backgroundColor: colors.surface, minHeight: 44, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  twoCol: { flexDirection: 'row', gap: spacing.sm },
  col: { flex: 1 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  memberChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 4, paddingRight: spacing.md, paddingVertical: 4, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  chipActive: { backgroundColor: colors.primary },
  chipText: { ...typography.subtitle2, color: colors.textSecondary },
  chipTextActive: { color: colors.textOnPrimary },
  coordsHint: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.xs },
  recentChip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.primarySoft, maxWidth: 200 },
  recentText: { ...typography.caption, color: colors.primary },
  reminderNote: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs, fontStyle: 'italic' },
  saveRow: { marginTop: spacing.lg },
});
