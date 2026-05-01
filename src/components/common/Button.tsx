import React from 'react';
import { Pressable, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle, View } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, borderRadius, touchTargetSize } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'text';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  accessibilityLabel?: string;
}

function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  leftIcon,
  accessibilityLabel,
}: ButtonProps) {
  const textColor =
    variant === 'outline' || variant === 'text' ? colors.primary : colors.textOnPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={accessibilityLabel || title}
      accessibilityRole="button"
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.base,
        sizeStyles[size],
        variantStyles[variant],
        variant === 'primary' && shadows.xs,
        fullWidth && styles.fullWidth,
        hovered && hoverStyles[variant],
        pressed && pressStyles[variant],
        (disabled || loading) && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <View style={styles.contentRow}>
          {leftIcon ? <View style={styles.icon}>{leftIcon}</View> : null}
          <Text style={[typography.button, { color: textColor } as TextStyle]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export default React.memo(Button);

const styles = StyleSheet.create({
  base: {
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    minHeight: touchTargetSize,
  },
  contentRow: { flexDirection: 'row', alignItems: 'center' },
  icon: { marginRight: spacing.sm },
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.5 },
});

const sizeStyles: Record<NonNullable<ButtonProps['size']>, ViewStyle> = {
  sm: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, minHeight: 36 },
  md: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  lg: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md, minHeight: 52 },
};

const variantStyles: Record<NonNullable<ButtonProps['variant']>, ViewStyle> = {
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.secondary },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.borderStrong },
  text: { backgroundColor: 'transparent' },
};

const hoverStyles: Record<NonNullable<ButtonProps['variant']>, ViewStyle> = {
  primary: { backgroundColor: colors.primaryDark },
  secondary: { backgroundColor: colors.secondaryDark },
  outline: { backgroundColor: colors.surfaceHover, borderColor: colors.primary },
  text: { backgroundColor: colors.surfaceHover },
};

const pressStyles: Record<NonNullable<ButtonProps['variant']>, ViewStyle> = {
  primary: { backgroundColor: colors.primaryDark, transform: [{ scale: 0.98 }] },
  secondary: { backgroundColor: colors.secondaryDark, transform: [{ scale: 0.98 }] },
  outline: { backgroundColor: colors.primarySoft },
  text: { backgroundColor: colors.surfaceVariant },
};
