import React, { useState } from 'react';
import { View, Text, TextInput as RNTextInput, StyleSheet, TextInputProps as RNTextInputProps } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

interface TextInputProps extends Omit<RNTextInputProps, 'style'> {
  label: string;
  error?: string | null;
  accessibilityLabel?: string;
}

function TextInput({ label, error, accessibilityLabel, ...props }: TextInputProps) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.error : focused ? colors.primary : colors.border;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: focused ? colors.primary : colors.textSecondary }]}>{label}</Text>
      <RNTextInput
        style={[styles.input, { borderColor }]}
        placeholderTextColor={colors.textDisabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={accessibilityLabel || label}
        {...props}
      />
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

export default React.memo(TextInput);

const styles = StyleSheet.create({
  container: { marginBottom: spacing.md },
  label: { fontSize: 12, fontWeight: '500', marginBottom: spacing.xs },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontSize: 16, color: colors.text, backgroundColor: colors.surface, minHeight: 48 },
  error: { fontSize: 12, color: colors.error, marginTop: spacing.xs },
});
