import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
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
    backgroundColor: '#FFF8E1',
    borderRadius: 8,
    padding: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  body: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
});
