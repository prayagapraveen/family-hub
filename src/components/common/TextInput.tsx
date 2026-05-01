import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput as RNTextInput,
  StyleSheet,
  TextInputProps as RNTextInputProps,
  Platform,
} from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

interface TextInputProps extends Omit<RNTextInputProps, 'style'> {
  label: string;
  error?: string | null;
  helper?: string;
  accessibilityLabel?: string;
}

function TextInput({ label, error, helper, accessibilityLabel, ...props }: TextInputProps) {
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? colors.error
    : focused
    ? colors.primary
    : colors.border;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <RNTextInput
        style={[
          styles.input,
          { borderColor },
          focused && !error ? shadows.focusRing : null,
          Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
        ]}
        placeholderTextColor={colors.textDisabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={accessibilityLabel || label}
        {...props}
      />
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : helper ? (
        <Text style={styles.helper}>{helper}</Text>
      ) : null}
    </View>
  );
}

export default React.memo(TextInput);

const styles = StyleSheet.create({
  container: { marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs },
  input: {
    ...typography.body1,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    color: colors.text,
    backgroundColor: colors.surface,
    minHeight: 44,
  },
  error: { ...typography.caption, color: colors.error, marginTop: spacing.xs },
  helper: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
});
