import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '../../store/hooks';
import { selectMembers } from '../../store/slices/familySlice';
import { selectSteps, selectSharedHealth } from '../../store/slices/healthSlice';
import { stepsForDay, weeklySteps } from '../../utils/healthStats';
import { UNIT_FOR } from '../../types/health';
import MemberAvatar from '../../components/MemberAvatar';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

const todayIso = () => new Date().toISOString().slice(0, 10);

export default function FamilyHealthScreen() {
  const { t } = useTranslation();
  const members = useAppSelector(selectMembers);
  const steps = useAppSelector(selectSteps);
  const shared = useAppSelector(selectSharedHealth);
  const [win, setWin] = useState<'today' | 'week'>('today');

  const ranked = useMemo(() => {
    const today = todayIso();
    return members
      .map((m) => ({ m, today: stepsForDay(steps, m.id, today), week: weeklySteps(steps, m.id, today) }))
      .sort((a, b) => (win === 'today' ? b.today - a.today : b.week - a.week));
  }, [members, steps, win]);

  const sharedByMember = useMemo(() => {
    return shared
      .map((s) => ({ snap: s, member: members.find((m) => m.uid && m.uid === s.ownerUid) }))
      .filter((x) => x.member && (x.snap.weight || x.snap.bp || x.snap.sugar));
  }, [shared, members]);

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={680}>
        <ScrollView contentContainerStyle={styles.content}>
          {/* Steps comparison */}
          <View style={styles.headRow}>
            <Text style={styles.section}>{t('health.stepsCompare')}</Text>
            <View style={styles.toggle}>
              {(['today', 'week'] as const).map((w) => (
                <Pressable key={w} style={[styles.toggleBtn, win === w && styles.toggleActive]} onPress={() => setWin(w)}>
                  <Text style={[styles.toggleText, win === w && styles.toggleTextActive]}>{t(`health.${w}`)}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          {ranked.map((r, i) => {
            const v = win === 'today' ? r.today : r.week;
            return (
              <View key={r.m.id} style={[styles.row, i === 0 && v > 0 && styles.rowTop]}>
                <Text style={styles.rank}>{i === 0 && v > 0 ? '🏆' : i + 1}</Text>
                <MemberAvatar name={r.m.name} color={r.m.avatarColor} emoji={r.m.emoji} size="small" />
                <Text style={styles.name}>{r.m.name}</Text>
                <Text style={styles.steps}>{v.toLocaleString()}</Text>
              </View>
            );
          })}

          {/* Shared health (opt-in only) */}
          <Text style={styles.section}>{t('health.sharedTitle')}</Text>
          {sharedByMember.length === 0 ? (
            <Text style={styles.muted}>{t('health.noneShared')}</Text>
          ) : (
            sharedByMember.map(({ snap, member }) => (
              <View key={snap.ownerUid} style={styles.card}>
                <View style={styles.cardHead}>
                  <MemberAvatar name={member!.name} color={member!.avatarColor} emoji={member!.emoji} size="small" />
                  <Text style={styles.name}>{member!.name}</Text>
                </View>
                {snap.weight ? <Text style={styles.metric}>{t('health.weight')}: {snap.weight.value} {UNIT_FOR.weight}</Text> : null}
                {snap.bp ? <Text style={styles.metric}>{t('health.bp')}: {snap.bp.systolic}/{snap.bp.diastolic} {UNIT_FOR.bp}</Text> : null}
                {snap.sugar ? <Text style={styles.metric}>{t('health.sugar')}: {snap.sugar.value} {UNIT_FOR.sugar}</Text> : null}
              </View>
            ))
          )}
        </ScrollView>
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  section: { ...typography.overline, color: colors.textMuted, marginTop: spacing.lg, marginBottom: spacing.sm },
  toggle: { flexDirection: 'row', gap: 4 },
  toggleBtn: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  toggleActive: { backgroundColor: colors.primary },
  toggleText: { ...typography.caption, color: colors.textSecondary },
  toggleTextActive: { color: colors.textOnPrimary },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.xs, ...shadows.xs },
  rowTop: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  rank: { ...typography.subtitle1, color: colors.textSecondary, width: 24, textAlign: 'center' },
  name: { ...typography.subtitle1, color: colors.text, flex: 1 },
  steps: { ...typography.h3, color: colors.primary, fontWeight: '800' },
  muted: { ...typography.body2, color: colors.textMuted },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.xs, ...shadows.xs },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  metric: { ...typography.body2, color: colors.text, marginTop: 2 },
});
