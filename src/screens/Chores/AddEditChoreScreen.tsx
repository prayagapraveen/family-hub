import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { ChoresStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId, selectMembers } from '../../store/slices/familySlice';
import { selectChores, addChore, updateChore, archiveChore } from '../../store/slices/choreSlice';
import {
  CHORE_CATEGORIES,
  CHORE_FREQUENCIES,
  EFFORT_PAIN_LEVELS,
  type ChoreCategory,
  type ChoreFrequency,
  type ChoreLevel,
  type ChoreTaskType,
} from '../../types/chore';
import { calcPoints } from '../../utils/chorePoints';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import MemberAvatar from '../../components/MemberAvatar';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { confirmDestructive } from '../../utils/confirm';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Rt = RouteProp<ChoresStackParamList, 'AddEditChore'>;

const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress} accessibilityRole="button" accessibilityState={active ? { selected: true } : {}}>
    <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
  </Pressable>
);

export default function AddEditChoreScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute<Rt>();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((s) => s.auth.user?.uid);
  const members = useAppSelector(selectMembers);
  const chores = useAppSelector(selectChores);

  const choreId = route.params?.choreId;
  const existing = useMemo(() => chores.find((c) => c.id === choreId), [chores, choreId]);
  const isEdit = Boolean(existing);

  const [name, setName] = useState(existing?.name ?? '');
  const [category, setCategory] = useState<ChoreCategory>(existing?.category ?? 'cleaning');
  const [frequency, setFrequency] = useState<ChoreFrequency>(existing?.frequency ?? 'daily');
  const [effort, setEffort] = useState<ChoreLevel>(existing?.effort ?? 'low');
  const [painLevel, setPainLevel] = useState<ChoreLevel>(existing?.painLevel ?? 'low');
  const [assigneeMemberId, setAssigneeMemberId] = useState<string | null>(existing?.assigneeMemberId ?? null);
  const [error, setError] = useState<string | null>(null);

  const taskType: ChoreTaskType = category === 'mental' ? 'mental' : 'physical';
  const points = calcPoints({ effort, painLevel, frequency });

  const save = () => {
    if (!familyId || !currentUid) return;
    if (!name.trim()) {
      setError(t('chores.nameRequired'));
      return;
    }
    const input = { name: name.trim(), category, taskType, effort, painLevel, frequency, assigneeMemberId };
    if (isEdit && existing) {
      dispatch(updateChore({ familyId, choreId: existing.id, data: input, byUid: currentUid }));
    } else {
      dispatch(addChore({ familyId, byUid: currentUid, input }));
    }
    navigation.goBack();
  };

  const remove = () => {
    if (!familyId || !currentUid || !existing) return;
    confirmDestructive(t('chores.removeTitle'), t('chores.removeMsg', { name: existing.name }), () => {
      dispatch(archiveChore({ familyId, choreId: existing.id, byUid: currentUid }));
      navigation.goBack();
    }, t('common.delete'));
  };

  const lvl = (l: ChoreLevel) => t(`chores.level_${l}`);

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ResponsiveContainer>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TextInput label={t('chores.choreName')} value={name} onChangeText={setName} error={error} maxLength={60} autoFocus placeholder={t('chores.choreNamePlaceholder')} />

          <Text style={styles.label}>{t('chores.categoryLabel')}</Text>
          <View style={styles.chipWrap}>
            {CHORE_CATEGORIES.map((c) => <Chip key={c} label={t(`chores.category_${c}`)} active={category === c} onPress={() => setCategory(c)} />)}
          </View>

          <Text style={styles.label}>{t('chores.frequencyLabel')}</Text>
          <View style={styles.chipWrap}>
            {CHORE_FREQUENCIES.map((f) => <Chip key={f} label={t(`chores.freq_${f}`)} active={frequency === f} onPress={() => setFrequency(f)} />)}
          </View>

          <Text style={styles.label}>{t('chores.effortLabel')}</Text>
          <View style={styles.chipWrap}>
            {EFFORT_PAIN_LEVELS.map((l) => <Chip key={l} label={lvl(l)} active={effort === l} onPress={() => setEffort(l)} />)}
          </View>

          <Text style={styles.label}>{t('chores.painLabel')}</Text>
          <View style={styles.chipWrap}>
            {EFFORT_PAIN_LEVELS.map((l) => <Chip key={l} label={lvl(l)} active={painLevel === l} onPress={() => setPainLevel(l)} />)}
          </View>

          {members.length > 0 ? (
            <>
              <Text style={styles.label}>{t('chores.assignee')}</Text>
              <View style={styles.chipWrap}>
                <Chip label={t('chores.unassigned')} active={assigneeMemberId === null} onPress={() => setAssigneeMemberId(null)} />
                {members.map((m) => (
                  <Pressable key={m.id} style={[styles.memberChip, assigneeMemberId === m.id && styles.chipActive]} onPress={() => setAssigneeMemberId(m.id)}>
                    <MemberAvatar name={m.name} color={m.avatarColor} emoji={m.emoji} size="small" />
                    <Text style={[styles.chipText, assigneeMemberId === m.id && styles.chipTextActive]}>{m.name}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          {/* Live points preview — auto only, no override */}
          <View style={styles.pointsCard}>
            <Text style={styles.pointsLabel}>{t('chores.pointsPreview')}</Text>
            <Text style={styles.pointsValue}>{points}</Text>
          </View>

          <View style={styles.saveRow}>
            <Button title={isEdit ? t('common.save') : t('chores.addChore')} onPress={save} fullWidth />
          </View>
          {isEdit ? (
            <View style={styles.removeRow}>
              <Button title={t('chores.removeChore')} onPress={remove} variant="outline" fullWidth />
            </View>
          ) : null}
        </ScrollView>
      </ResponsiveContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  label: { ...typography.label, color: colors.textSecondary, marginTop: spacing.md, marginBottom: spacing.xs },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  memberChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 4, paddingRight: spacing.md, paddingVertical: 4, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  chipActive: { backgroundColor: colors.primary },
  chipText: { ...typography.subtitle2, color: colors.textSecondary },
  chipTextActive: { color: colors.textOnPrimary },
  pointsCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.lg, padding: spacing.md, borderRadius: borderRadius.md, backgroundColor: colors.primarySoft },
  pointsLabel: { ...typography.subtitle1, color: colors.primary },
  pointsValue: { ...typography.h2, color: colors.primary, fontWeight: '800' },
  saveRow: { marginTop: spacing.lg },
  removeRow: { marginTop: spacing.sm },
});
