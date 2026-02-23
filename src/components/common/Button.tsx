import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, touchTargetSize } from '../../theme/spacing';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'text';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
}

function Button({ title, onPress, variant = 'primary', disabled = false, loading = false, fullWidth = false, accessibilityLabel }: ButtonProps) {
  const buttonStyle: ViewStyle[] = [styles.base, styles[variant]];
  if (fullWidth) buttonStyle.push(styles.fullWidth);
  if (disabled) buttonStyle.push(styles.disabled);

  const textColor = variant === 'outline' || variant === 'text' ? colors.primary : colors.textOnPrimary;

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={accessibilityLabel || title}
      accessibilityRole="button"
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <Text style={[styles.text, { color: textColor }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

export default React.memo(Button);

const styles = StyleSheet.create({
  base: { minHeight: touchTargetSize, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 8, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.secondary },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.primary },
  text: { backgroundColor: 'transparent' },
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.5 },
  // @ts-ignore
  text: { fontSize: 14, fontWeight: '600', textTransform: 'uppercase' },
});
