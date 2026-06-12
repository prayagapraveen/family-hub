import React from 'react';
import { Pressable, Text, StyleSheet, View, ActivityIndicator, Platform } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, borderRadius, touchTargetSize } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface Props {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  label?: string;
}

// Inline SVG of the Google "G" mark, rendered via web's <img> on web
// and a fallback "G" glyph on native (we don't ship the SVG asset to native).
function GoogleGlyph() {
  if (Platform.OS === 'web') {
    return (
      <View style={styles.iconWrap}>
        {/* @ts-ignore — img is a valid web element for react-native-web */}
        <img
          alt=""
          width={18}
          height={18}
          src={
            'data:image/svg+xml;utf8,' +
            encodeURIComponent(
              '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18">' +
                '<path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84c-.21 1.13-.84 2.08-1.79 2.72v2.26h2.9c1.7-1.57 2.69-3.88 2.69-6.62z"/>' +
                '<path fill="#34A853" d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.9-2.26c-.81.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.96v2.33A8.997 8.997 0 0 0 9 18z"/>' +
                '<path fill="#FBBC05" d="M3.95 10.7A5.41 5.41 0 0 1 3.66 9c0-.59.1-1.16.29-1.7V4.97H.96A8.997 8.997 0 0 0 0 9c0 1.45.35 2.82.96 4.03l2.99-2.33z"/>' +
                '<path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0 5.48 0 2.44 2.02.96 4.97l2.99 2.33C4.66 5.17 6.65 3.58 9 3.58z"/>' +
              '</svg>',
            )
          }
        />
      </View>
    );
  }
  return (
    <View style={[styles.iconWrap, styles.iconFallback]}>
      <Text style={styles.iconFallbackText}>G</Text>
    </View>
  );
}

export function GoogleSignInButton({ onPress, loading, disabled, label = 'Continue with Google' }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
        styles.button,
        hovered && styles.buttonHover,
        pressed && styles.buttonPress,
        (disabled || loading) && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} size="small" />
      ) : (
        <View style={styles.row}>
          <GoogleGlyph />
          <Text style={styles.label}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTargetSize,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonHover: { backgroundColor: colors.surfaceHover },
  buttonPress: { backgroundColor: colors.surfaceVariant, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconWrap: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
  iconFallback: {
    backgroundColor: '#4285F4',
    borderRadius: 9,
  },
  iconFallbackText: { ...typography.caption, color: '#fff', fontWeight: '700' },
  label: { ...typography.button, color: colors.text },
});
