import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput as RNTextInput, Platform, KeyboardAvoidingView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { HealthStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectHealthEntries, addHealthEntry, updateHealthEntry, deleteHealthEntry } from '../../store/slices/healthSlice';
import { METRIC_TYPES, UNIT_FOR, type MetricType } from '../../types/health';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { confirmDestructive } from '../../utils/confirm';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Rt = RouteProp<HealthStackParamList, 'LogHealthEntry'>;

export default function LogHealthEntryScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute<Rt>();
  const dispatch = useAppDispatch();
  const uid = useAppSelector((s) => s.auth.user?.uid);
  const entries = useAppSelector(selectHealthEntries);

  const entryId = route.params?.entryId;
  const existing = useMemo(() => entries.find((e) => e.id === entryId), [entries, entryId]);
  const isEdit = Boolean(existing);

  const [metricType, setMetricType] = useState<MetricType>(existing?.metricType ?? route.params?.metricType ?? 'weight');
  const [value, setValue] = useState(existing ? String(existing.value) : '');
  const [secondary, setSecondary] = useState(existing?.valueSecondary != null ? String(existing.valueSecondary) : '');
  const [error, setError] = useState<string | null>(null);

  const valueLabel = metricType === 'weight' ? t('health.weightKg') : metricType === 'bp' ? t('health.systolic') : t('health.sugarValue');

  const save = () => {
    if (!uid) return;
    const v = Number(value.trim().replace(',', '.'));
    if (Number.isNaN(v) || v <= 0) return setError(t('health.valueRequired'));
    let sec: number | null = null;
    if (metricType === 'bp') {
      sec = Number(secondary.trim());
      if (Number.isNaN(sec) || sec <= 0) return setError(t('health.diastolicRequired'));
    }
    if (isEdit && existing) {
      dispatch(updateHealthEntry({ uid, entryId: existing.id, data: { value: v, valueSecondary: sec } }));
    } else {
      dispatch(addHealthEntry({ uid, input: { metricType, value: v, valueSecondary: sec, unit: UNIT_FOR[metricType] } }));
    }
    navigation.goBack();
  };

  const remove = () => {
    if (!uid || !existing) return;
    confirmDestructive(t('health.deleteTitle'), t('health.deleteMsg'), () => {
      dispatch(deleteHealthEntry({ uid, entryId: existing.id }));
      navigation.goBack();
    }, t('common.delete'));
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ResponsiveContainer>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {!isEdit ? (
            <>
              <Text style={styles.label}>{t('health.metric')}</Text>
              <View style={styles.chipWrap}>
                {METRIC_TYPES.map((m) => (
                  <Pressable key={m} style={[styles.chip, metricType === m && styles.chipActive]} onPress={() => setMetricType(m)}>
                    <Text style={[styles.chipText, metricType === m && styles.chipTextActive]}>{t(`health.${m}`)}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          <Text style={styles.label}>{valueLabel}</Text>
          <RNTextInput style={styles.input} value={value} onChangeText={(v) => { setValue(v); setError(null); }} placeholder="0" placeholderTextColor={colors.textDisabled} keyboardType="numeric" autoFocus />

          {metricType === 'bp' ? (
            <>
              <Text style={styles.label}>{t('health.diastolic')}</Text>
              <RNTextInput style={styles.input} value={secondary} onChangeText={(v) => { setSecondary(v); setError(null); }} placeholder="0" placeholderTextColor={colors.textDisabled} keyboardType="numeric" />
            </>
          ) : null}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.saveRow}>
            <Button title={isEdit ? t('common.save') : t('health.logEntry')} onPress={save} fullWidth />
          </View>
          {isEdit ? (
            <View style={styles.removeRow}>
              <Button title={t('common.delete')} onPress={remove} variant="outline" fullWidth />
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
  chipActive: { backgroundColor: colors.primary },
  chipText: { ...typography.subtitle2, color: colors.textSecondary },
  chipTextActive: { color: colors.textOnPrimary },
  input: { ...typography.h3, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, paddingVertical: 12, color: colors.text, backgroundColor: colors.surface, minHeight: 48, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  error: { ...typography.caption, color: colors.error, marginTop: spacing.sm },
  saveRow: { marginTop: spacing.lg },
  removeRow: { marginTop: spacing.sm },
});
