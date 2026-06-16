import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TextInput as RNTextInput, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectHealthProfile, selectShareHealth, setHealthProfile, setShareHealth } from '../../store/slices/healthSlice';
import { METRIC_TYPES } from '../../types/health';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export default function HealthProfileScreen() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const uid = useAppSelector((s) => s.auth.user?.uid);
  const profile = useAppSelector(selectHealthProfile);
  const share = useAppSelector(selectShareHealth);

  const [height, setHeight] = useState(profile.height != null ? String(profile.height) : '');
  const [age, setAge] = useState(profile.age != null ? String(profile.age) : '');
  const [gender, setGender] = useState(profile.gender ?? '');

  const saveProfile = () => {
    if (!uid) return;
    const h = Number(height.trim());
    const a = Number(age.trim());
    dispatch(setHealthProfile({ uid, profile: {
      height: !Number.isNaN(h) && h > 0 ? h : null,
      age: !Number.isNaN(a) && a > 0 ? a : null,
      gender: gender.trim() || null,
    } }));
  };

  const toggle = (metric: 'weight' | 'bp' | 'sugar', v: boolean) => {
    if (uid) dispatch(setShareHealth({ uid, share: { [metric]: v } }));
  };

  return (
    <ResponsiveContainer style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.section}>{t('health.profile')}</Text>
        <Text style={styles.label}>{t('health.height')}</Text>
        <RNTextInput style={styles.input} value={height} onChangeText={setHeight} placeholder="cm" placeholderTextColor={colors.textDisabled} keyboardType="numeric" />
        <Text style={styles.label}>{t('health.age')}</Text>
        <RNTextInput style={styles.input} value={age} onChangeText={setAge} placeholder="—" placeholderTextColor={colors.textDisabled} keyboardType="numeric" />
        <Text style={styles.label}>{t('health.gender')}</Text>
        <RNTextInput style={styles.input} value={gender} onChangeText={setGender} placeholder="—" placeholderTextColor={colors.textDisabled} />
        <View style={styles.saveRow}><Button title={t('common.save')} onPress={saveProfile} fullWidth /></View>

        <Text style={styles.section}>{t('health.sharing')}</Text>
        <Text style={styles.shareHint}>{t('health.sharingHint')}</Text>
        {METRIC_TYPES.map((m) => (
          <View key={m} style={styles.shareRow}>
            <Text style={styles.shareLabel}>{t(`health.${m}`)}</Text>
            <Switch
              value={share[m]}
              onValueChange={(v) => toggle(m, v)}
              trackColor={{ false: colors.border, true: colors.primary + '80' }}
              thumbColor={share[m] ? colors.primary : '#f4f3f4'}
            />
          </View>
        ))}
      </ScrollView>
    </ResponsiveContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  section: { ...typography.overline, color: colors.textMuted, marginTop: spacing.lg, marginBottom: spacing.sm },
  label: { ...typography.label, color: colors.textSecondary, marginTop: spacing.sm, marginBottom: spacing.xs },
  input: { ...typography.body1, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, paddingVertical: 10, color: colors.text, backgroundColor: colors.surface, minHeight: 44, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  saveRow: { marginTop: spacing.md },
  shareHint: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.sm },
  shareRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.xs, minHeight: 48 },
  shareLabel: { ...typography.body1, color: colors.text },
});
