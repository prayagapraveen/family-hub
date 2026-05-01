import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { needsIosInstallPrompt } from '../../utils/platformDetection';

export function IosInstallBanner() {
  if (!needsIosInstallPrompt()) return null;
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={styles.title}>Enable reminders on iPhone</Text>
      <Text style={styles.body}>
        To receive Family Hub reminders, open this site in Safari, tap the Share button, then
        choose &quot;Add to Home Screen&quot;. Open the app from your home screen and turn reminders
        on again.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.warningSoft,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  title: { ...typography.subtitle2, color: colors.text, marginBottom: spacing.xs },
  body: { ...typography.body2, color: colors.textSecondary },
});
