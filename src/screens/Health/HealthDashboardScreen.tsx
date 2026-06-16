import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput as RNTextInput, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HealthStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId, selectMembers } from '../../store/slices/familySlice';
import { selectHealthEntries, selectSteps, upsertSteps } from '../../store/slices/healthSlice';
import type { HealthEntry, MetricType } from '../../types/health';
import { UNIT_FOR } from '../../types/health';
import { entriesInWindow, lastSevenDays, stepsForDay, weeklySteps, type HealthWindow } from '../../utils/healthStats';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import TrendChart from './TrendChart';
import StepsBar from './StepsBar';
import { format, parseISO } from 'date-fns';
import { getDateFnsLocale } from '../../i18n/dateLocale';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

type Nav = NativeStackNavigationProp<HealthStackParamList, 'HealthMain'>;
const todayIso = () => new Date().toISOString().slice(0, 10);

export default function HealthDashboardScreen() {
  const { t } = useTranslation();
  const locale = getDateFnsLocale();
  const navigation = useNavigation<Nav>();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((s) => s.auth.user?.uid);
  const members = useAppSelector(selectMembers);
  const entries = useAppSelector(selectHealthEntries);
  const steps = useAppSelector(selectSteps);

  const [window, setWindow] = useState<HealthWindow>('week');
  const [stepInput, setStepInput] = useState('');

  const myMemberId = useMemo(() => members.find((m) => m.uid && m.uid === currentUid)?.id ?? null, [members, currentUid]);
  const weight = useMemo(() => entriesInWindow(entries.filter((e) => e.metricType === 'weight'), window, todayIso()), [entries, window]);

  const latest = (type: MetricType): HealthEntry | null =>
    entries.filter((e) => e.metricType === type).sort((a, b) => b.at.localeCompare(a.at))[0] ?? null;
  const recent = (type: MetricType, n = 4): HealthEntry[] =>
    entries.filter((e) => e.metricType === type).sort((a, b) => b.at.localeCompare(a.at)).slice(0, n);

  const fmt = (iso: string) => { try { return format(parseISO(iso), 'd MMM, HH:mm', { locale }); } catch { return iso; } };
  const bpLatest = latest('bp');
  const sugarLatest = latest('sugar');

  const week = useMemo(() => {
    if (!myMemberId) return [] as { date: string; count: number; label: string }[];
    return lastSevenDays(todayIso()).map((d) => ({
      date: d,
      count: stepsForDay(steps, myMemberId, d),
      label: (() => { try { return format(parseISO(d), 'EEEEE', { locale }); } catch { return d.slice(8); } })(),
    }));
  }, [steps, myMemberId, locale]);

  const todaySteps = myMemberId ? stepsForDay(steps, myMemberId, todayIso()) : 0;
  const weekTotal = myMemberId ? weeklySteps(steps, myMemberId, todayIso()) : 0;

  const saveSteps = () => {
    const n = Number(stepInput.trim());
    if (!familyId || !myMemberId || !currentUid || Number.isNaN(n) || n < 0) return;
    dispatch(upsertSteps({ familyId, memberId: myMemberId, date: todayIso(), count: Math.round(n), byUid: currentUid }));
    setStepInput('');
  };

  return (
    <View style={styles.container}>
      <ResponsiveContainer maxWidth={760}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.disclaimer}><Text style={styles.disclaimerText}>{t('health.disclaimer')}</Text></View>

          <View style={styles.actionRow}>
            <Pressable style={styles.actionChip} onPress={() => navigation.navigate('HealthProfile')}><Text style={styles.actionText}>⚙ {t('health.profileSharing')}</Text></Pressable>
            <Pressable style={styles.actionChip} onPress={() => navigation.navigate('FamilyHealth')}><Text style={styles.actionText}>👪 {t('health.familyTitle')}</Text></Pressable>
          </View>

          {/* Weight */}
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>{t('health.weight')}</Text>
              <View style={styles.toggle}>
                {(['week', 'month'] as HealthWindow[]).map((w) => (
                  <Pressable key={w} style={[styles.toggleBtn, window === w && styles.toggleActive]} onPress={() => setWindow(w)}>
                    <Text style={[styles.toggleText, window === w && styles.toggleTextActive]}>{t(`health.${w}`)}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <TrendChart entries={weight} unit={UNIT_FOR.weight} />
            <Pressable style={styles.logBtn} onPress={() => navigation.navigate('LogHealthEntry', { metricType: 'weight' })}>
              <Text style={styles.logBtnText}>+ {t('health.logWeight')}</Text>
            </Pressable>
          </View>

          {/* BP */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('health.bp')}</Text>
            <Text style={styles.bigValue}>{bpLatest ? `${bpLatest.value}/${bpLatest.valueSecondary ?? '–'} ${UNIT_FOR.bp}` : t('health.noData')}</Text>
            {recent('bp').map((e) => (
              <View key={e.id} style={styles.recentRow}><Text style={styles.recentVal}>{e.value}/{e.valueSecondary ?? '–'}</Text><Text style={styles.recentAt}>{fmt(e.at)}</Text></View>
            ))}
            <Pressable style={styles.logBtn} onPress={() => navigation.navigate('LogHealthEntry', { metricType: 'bp' })}><Text style={styles.logBtnText}>+ {t('health.logBp')}</Text></Pressable>
          </View>

          {/* Sugar */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('health.sugar')}</Text>
            <Text style={styles.bigValue}>{sugarLatest ? `${sugarLatest.value} ${UNIT_FOR.sugar}` : t('health.noData')}</Text>
            {recent('sugar').map((e) => (
              <View key={e.id} style={styles.recentRow}><Text style={styles.recentVal}>{e.value} {UNIT_FOR.sugar}</Text><Text style={styles.recentAt}>{fmt(e.at)}</Text></View>
            ))}
            <Pressable style={styles.logBtn} onPress={() => navigation.navigate('LogHealthEntry', { metricType: 'sugar' })}><Text style={styles.logBtnText}>+ {t('health.logSugar')}</Text></Pressable>
          </View>

          {/* Steps */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('health.steps')}</Text>
            <Text style={styles.bigValue}>{todaySteps.toLocaleString()} <Text style={styles.subtle}>{t('health.today')}</Text></Text>
            <Text style={styles.weekTotal}>{t('health.weekTotal', { count: weekTotal.toLocaleString() })}</Text>
            <StepsBar days={week} />
            <View style={styles.stepEntry}>
              <RNTextInput style={styles.stepInput} value={stepInput} onChangeText={setStepInput} placeholder={t('health.enterSteps')} placeholderTextColor={colors.textDisabled} keyboardType="numeric" />
              <Pressable style={styles.stepSave} onPress={saveSteps}><Text style={styles.stepSaveText}>{t('common.save')}</Text></Pressable>
            </View>
          </View>
        </ScrollView>
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  disclaimer: { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.md, padding: spacing.sm },
  disclaimerText: { ...typography.caption, color: colors.textSecondary },
  actionRow: { flexDirection: 'row', gap: spacing.xs },
  actionChip: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: borderRadius.md, backgroundColor: colors.surfaceVariant },
  actionText: { ...typography.subtitle2, color: colors.textSecondary },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, ...shadows.xs },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  cardTitle: { ...typography.overline, color: colors.textMuted },
  toggle: { flexDirection: 'row', gap: 4 },
  toggleBtn: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: borderRadius.full, backgroundColor: colors.surfaceVariant },
  toggleActive: { backgroundColor: colors.primary },
  toggleText: { ...typography.caption, color: colors.textSecondary },
  toggleTextActive: { color: colors.textOnPrimary },
  bigValue: { ...typography.h2, color: colors.text, marginBottom: spacing.xs },
  subtle: { ...typography.caption, color: colors.textMuted },
  weekTotal: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.sm },
  recentRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  recentVal: { ...typography.caption, color: colors.text },
  recentAt: { ...typography.caption, color: colors.textMuted },
  logBtn: { marginTop: spacing.sm, alignSelf: 'flex-start', paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.md, backgroundColor: colors.primarySoft },
  logBtnText: { ...typography.subtitle2, color: colors.primary },
  stepEntry: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  stepInput: { flex: 1, ...typography.body1, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, paddingVertical: 8, color: colors.text, backgroundColor: colors.surface, minHeight: 40, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  stepSave: { paddingHorizontal: spacing.lg, justifyContent: 'center', borderRadius: borderRadius.md, backgroundColor: colors.primary },
  stepSaveText: { ...typography.subtitle2, color: colors.textOnPrimary },
});
