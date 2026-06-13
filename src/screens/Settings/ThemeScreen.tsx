import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateTheme } from '../../store/slices/settingsSlice';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

const THEME_MODES: { labelKey: string; value: 'light' | 'dark' | 'system' }[] = [
  { labelKey: 'theme.light', value: 'light' },
  { labelKey: 'theme.dark', value: 'dark' },
  { labelKey: 'theme.system', value: 'system' },
];

const ACCENT_COLORS = [
  '#1976D2', '#388E3C', '#E64A19', '#7B1FA2',
  '#C2185B', '#00796B', '#F57C00', '#455A64',
];

export default function ThemeScreen() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.settings.theme);

  return (
    <ResponsiveContainer style={styles.container}>
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {/* Theme mode */}
      <Text style={styles.sectionLabel}>{t('theme.mode')}</Text>
      <View style={styles.modeRow}>
        {THEME_MODES.map((m) => (
          <TouchableOpacity
            key={m.value}
            style={[styles.modeBtn, theme.mode === m.value && styles.modeBtnActive]}
            onPress={() => dispatch(updateTheme({ mode: m.value }))}
            accessibilityRole="button"
          >
            <Text style={[styles.modeBtnText, theme.mode === m.value && styles.modeBtnTextActive]}>
              {t(m.labelKey)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Accent color */}
      <Text style={styles.sectionLabel}>{t('theme.accentColor')}</Text>
      <View style={styles.colorGrid}>
        {ACCENT_COLORS.map((color) => (
          <TouchableOpacity
            key={color}
            style={[styles.colorCircle, { backgroundColor: color }, theme.accentColor === color && styles.colorSelected]}
            onPress={() => dispatch(updateTheme({ accentColor: color }))}
            accessibilityLabel={`Accent color ${color}`}
            accessibilityRole="button"
          />
        ))}
      </View>

      {/* Preview */}
      <Text style={styles.sectionLabel}>{t('theme.preview')}</Text>
      <View style={[styles.previewCard, { borderLeftColor: theme.accentColor }]}>
        <Text style={[styles.previewTitle, { color: theme.accentColor }]}>{t('theme.sampleEvent')}</Text>
        <Text style={styles.previewTime}>9:00 AM - 10:00 AM</Text>
        <Text style={styles.previewMember}>{t('theme.sampleMember')}</Text>
      </View>

      <View style={[styles.previewButton, { backgroundColor: theme.accentColor }]}>
        <Text style={styles.previewButtonText}>{t('theme.sampleButton')}</Text>
      </View>
    </ScrollView>
    </ResponsiveContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  sectionLabel: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: spacing.md, marginTop: spacing.lg },
  modeRow: { flexDirection: 'row' },
  modeBtn: { flex: 1, paddingVertical: spacing.md, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', marginRight: spacing.xs },
  modeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeBtnText: { fontSize: 14, fontWeight: '500', color: colors.text },
  modeBtnTextActive: { color: colors.textOnPrimary },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  colorCircle: { width: 44, height: 44, borderRadius: 22, margin: spacing.xs },
  colorSelected: { borderWidth: 3, borderColor: colors.text },
  previewCard: { backgroundColor: colors.surface, borderRadius: 8, borderLeftWidth: 4, padding: spacing.md, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, marginBottom: spacing.md },
  previewTitle: { fontSize: 16, fontWeight: '600' },
  previewTime: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  previewMember: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  previewButton: { borderRadius: 8, paddingVertical: spacing.md, alignItems: 'center' },
  previewButtonText: { fontSize: 14, fontWeight: '600', color: '#FFF' },
});
