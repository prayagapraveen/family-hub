import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { ChoresStackParamList } from '../../navigation/types';
import { useAppSelector } from '../../store/hooks';
import { selectMembers, selectMemberNameMap } from '../../store/slices/familySlice';
import { selectChoreCompletions } from '../../store/slices/choreSlice';
import { lifetimePoints } from '../../utils/leaderboard';
import { progressToNext } from '../../utils/levels';
import { BADGES, badgesForMember } from '../../utils/badges';
import MemberAvatar from '../../components/MemberAvatar';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type Rt = RouteProp<ChoresStackParamList, 'MemberProgress'>;

export default function MemberProgressScreen() {
  const { t } = useTranslation();
  const route = useRoute<Rt>();
  const { memberId } = route.params;
  const members = useAppSelector(selectMembers);
  const nameMap = useAppSelector(selectMemberNameMap);
  const completions = useAppSelector(selectChoreCompletions);

  const member = members.find((m) => m.id === memberId);
  const points = lifetimePoints(completions, memberId);
  const prog = progressToNext(points);
  const earned = useMemo(() => new Set(badgesForMember(completions, memberId)), [completions, memberId]);

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={620}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.head}>
            {member ? <MemberAvatar name={member.name} color={member.avatarColor} emoji={member.emoji} size="large" /> : null}
            <Text style={styles.name}>{nameMap[memberId] ?? t('calendar.unknownMember')}</Text>
            <Text style={styles.level}>{t('chores.levelN', { n: prog.level })}</Text>
          </View>

          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${Math.round(prog.fraction * 100)}%` }]} />
          </View>
          <Text style={styles.barLabel}>
            {prog.next != null
              ? t('chores.toNextLevel', { current: prog.intoLevel, span: prog.span })
              : t('chores.maxLevel')}
          </Text>
          <Text style={styles.lifetime}>{t('chores.lifetimePoints', { points })}</Text>

          <Text style={styles.section}>{t('chores.badges')}</Text>
          <View style={styles.badgeWrap}>
            {BADGES.map((b) => {
              const got = earned.has(b.key);
              return (
                <View key={b.key} style={[styles.badge, !got && styles.badgeLocked]}>
                  <Text style={[styles.badgeEmoji, !got && styles.badgeLockedText]}>{b.emoji}</Text>
                  <Text style={[styles.badgeName, !got && styles.badgeLockedText]} numberOfLines={2}>{t(b.nameKey)}</Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  head: { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.lg },
  name: { ...typography.h2, color: colors.text },
  level: { ...typography.subtitle1, color: colors.primary, fontWeight: '700' },
  barTrack: { height: 14, borderRadius: 7, backgroundColor: colors.surfaceVariant, overflow: 'hidden' },
  barFill: { height: 14, borderRadius: 7, backgroundColor: colors.primary },
  barLabel: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.xs, textAlign: 'center' },
  lifetime: { ...typography.body2, color: colors.text, textAlign: 'center', marginTop: spacing.sm },
  section: { ...typography.overline, color: colors.textMuted, marginTop: spacing.xl, marginBottom: spacing.sm },
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  badge: { width: 96, alignItems: 'center', padding: spacing.md, borderRadius: borderRadius.md, backgroundColor: colors.primarySoft, ...shadows.xs },
  badgeLocked: { backgroundColor: colors.surfaceVariant, opacity: 0.6 },
  badgeEmoji: { fontSize: 28 },
  badgeName: { ...typography.caption, color: colors.text, textAlign: 'center', marginTop: 4 },
  badgeLockedText: { color: colors.textMuted },
});
