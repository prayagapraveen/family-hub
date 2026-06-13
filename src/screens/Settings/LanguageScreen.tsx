import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '../../store/hooks';
import { updateLanguage } from '../../store/slices/settingsSlice';
import { SUPPORTED_LANGUAGES, LANGUAGE_NAMES, setLanguage, type Language } from '../../i18n';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export default function LanguageScreen() {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const active = i18n.language as Language;

  return (
    <ResponsiveContainer style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>{t('language.subtitle')}</Text>
        {SUPPORTED_LANGUAGES.map((lng) => {
          const selected = active === lng;
          return (
            <Pressable
              key={lng}
              style={styles.row}
              onPress={() => {
                setLanguage(lng); // apply immediately for instant re-render
                dispatch(updateLanguage(lng)); // persist + keep store in sync
              }}
              accessibilityRole="button"
              accessibilityState={selected ? { selected: true } : {}}
            >
              <Text style={styles.name}>{LANGUAGE_NAMES[lng]}</Text>
              {selected ? <Text style={styles.check}>✓</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </ResponsiveContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg },
  subtitle: { ...typography.body2, color: colors.textSecondary, marginBottom: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.xs,
    minHeight: 48,
  },
  name: { ...typography.body1, color: colors.text },
  check: { ...typography.subtitle1, color: colors.primary, fontWeight: '700' },
});
