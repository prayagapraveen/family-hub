import React from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateNotificationPrefs } from '../../store/slices/settingsSlice';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { IosInstallBanner } from '../../components/IosInstallBanner';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';

const REMINDER_OPTIONS = [
  { labelKey: 'notifications.min15', value: 15 },
  { labelKey: 'notifications.min30', value: 30 },
  { labelKey: 'notifications.hour1', value: 60 },
  { labelKey: 'notifications.hour2', value: 120 },
];

export default function NotificationPrefsScreen() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const prefs = useAppSelector((state) => state.settings.notifications);

  const ToggleRow = ({ label, value, onToggle }: { label: string; value: boolean; onToggle: (v: boolean) => void }) => (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.border, true: colors.primary + '80' }}
        thumbColor={value ? colors.primary : '#f4f3f4'}
      />
    </View>
  );

  return (
    <ResponsiveContainer style={styles.container}>
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <ToggleRow
        label={t('notifications.dailySummary')}
        value={prefs.dailySummaryEnabled}
        onToggle={(v) => dispatch(updateNotificationPrefs({ dailySummaryEnabled: v }))}
      />

      {prefs.dailySummaryEnabled && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t('notifications.summaryTime')}</Text>
          <View style={styles.timeRow}>
            {['19:00', '20:00', '20:30', '21:00'].map((time) => (
              <TouchableOpacity
                key={time}
                style={[styles.timeBtn, prefs.dailySummaryTime === time && styles.timeBtnActive]}
                onPress={() => dispatch(updateNotificationPrefs({ dailySummaryTime: time }))}
              >
                <Text style={[styles.timeBtnText, prefs.dailySummaryTime === time && styles.timeBtnTextActive]}>
                  {formatTime(time)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <View style={styles.divider} />

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{t('notifications.eventReminder')}</Text>
        <View style={styles.optionsRow}>
          {REMINDER_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.optionBtn, prefs.eventReminderMinutes === opt.value && styles.optionBtnActive]}
              onPress={() => dispatch(updateNotificationPrefs({ eventReminderMinutes: opt.value }))}
            >
              <Text style={[styles.optionText, prefs.eventReminderMinutes === opt.value && styles.optionTextActive]}>
                {t(opt.labelKey)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.divider} />

      <ToggleRow
        label={t('notifications.pushNotifications')}
        value={prefs.pushEnabled}
        onToggle={(v) => dispatch(updateNotificationPrefs({ pushEnabled: v }))}
      />

      {prefs.pushEnabled && <IosInstallBanner />}
    </ScrollView>
    </ResponsiveContainer>
  );
}

function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${ampm}`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { padding: spacing.lg },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md, minHeight: 48 },
  toggleLabel: { fontSize: 16, color: colors.text },
  section: { marginVertical: spacing.sm },
  sectionLabel: { fontSize: 14, fontWeight: '500', color: colors.textSecondary, marginBottom: spacing.sm },
  timeRow: { flexDirection: 'row', flexWrap: 'wrap' },
  timeBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginRight: spacing.xs, marginBottom: spacing.xs },
  timeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  timeBtnText: { fontSize: 14, color: colors.text },
  timeBtnTextActive: { color: colors.textOnPrimary },
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  optionBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginRight: spacing.xs, marginBottom: spacing.xs },
  optionBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionText: { fontSize: 14, color: colors.text },
  optionTextActive: { color: colors.textOnPrimary },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
});
