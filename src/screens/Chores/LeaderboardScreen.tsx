import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { ChoresStackParamList } from '../../navigation/types';
import { useAppSelector } from '../../store/hooks';
import { selectMembers, selectMemberNameMap } from '../../store/slices/familySlice';
import { selectChoreCompletions } from '../../store/slices/choreSlice';
import { buildLeaderboard, filterByWindow, type LeaderWindow } from '../../utils/leaderboard';
import { levelForPoints } from '../../utils/levels';
import MemberAvatar from '../../components/MemberAvatar';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type Nav = NativeStackNavigationProp<ChoresStackParamList, 'Leaderboard'>;
const WINDOWS: LeaderWindow[] = ['week', 'month', 'lifetime'];

export default function LeaderboardScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const completions = useAppSelector(selectChoreCompletions);
  const members = useAppSelector(selectMembers);
  const nameMap = useAppSelector(selectMemberNameMap);
  const [window, setWindow] = useState<LeaderWindow>('week');

  const todayIso = new Date().toISOString().slice(0, 10);
  const rows = useMemo(
    () => buildLeaderboard(filterByWindow(completions, window, todayIso)),
    [completions, window, todayIso],
  );
  const memberById = useMemo(() => Object.fromEntries(members.map((m) => [m.id, m])), [members]);

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={620}>
        <View style={styles.toggle}>
          {WINDOWS.map((w) => (
            <Pressable key={w} style={[styles.toggleBtn, window === w && styles.toggleActive]} onPress={() => setWindow(w)}>
              <Text style={[styles.toggleText, window === w && styles.toggleTextActive]}>{t(`chores.window_${w}`)}</Text>
            </Pressable>
          ))}
        </View>

        <FlatList
          data={rows}
          keyExtractor={(r) => r.memberId}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>{t('chores.noPointsYet')}</Text>}
          renderItem={({ item, index }) => {
            const m = memberById[item.memberId];
            const top = index === 0;
            return (
              <Pressable
                style={[styles.row, top && styles.rowTop]}
                onPress={() => navigation.navigate('MemberProgress', { memberId: item.memberId })}
              >
                <Text style={[styles.rank, top && styles.rankTop]}>{top ? '🏆' : item.rank}</Text>
                {m ? <MemberAvatar name={m.name} color={m.avatarColor} emoji={m.emoji} size="small" /> : null}
                <View style={styles.body}>
                  <Text style={styles.name}>{nameMap[item.memberId] ?? t('calendar.unknownMember')}</Text>
                  <Text style={styles.sub}>{t('chores.levelN', { n: levelForPoints(item.points) })} · {t('chores.nDone', { count: item.completions })}</Text>
                </View>
                <Text style={styles.points}>{item.points}</Text>
              </Pressable>
            );
          }}
        />
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  toggle: { flexDirection: 'row', gap: spacing.xs, padding: spacing.md },
  toggleBtn: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: borderRadius.md, backgroundColor: colors.surfaceVariant },
  toggleActive: { backgroundColor: colors.primary },
  toggleText: { ...typography.subtitle2, color: colors.textSecondary },
  toggleTextActive: { color: colors.textOnPrimary },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  empty: { ...typography.body1, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.xs, ...shadows.xs },
  rowTop: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  rank: { ...typography.subtitle1, color: colors.textSecondary, width: 24, textAlign: 'center' },
  rankTop: { fontSize: 18 },
  body: { flex: 1 },
  name: { ...typography.subtitle1, color: colors.text },
  sub: { ...typography.caption, color: colors.textSecondary, marginTop: 1 },
  points: { ...typography.h3, color: colors.primary, fontWeight: '800' },
});
