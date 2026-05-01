import React from 'react';
import { View, Pressable, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { shadows } from '../../theme/shadows';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  elevation?: 0 | 1 | 2 | 3;
  bordered?: boolean;
}

function Card({ children, style, onPress, elevation = 1, bordered = true }: CardProps) {
  const elevationMap: Record<number, ViewStyle> = {
    0: {},
    1: shadows.xs,
    2: shadows.sm,
    3: shadows.md,
  };
  const baseStyle = [styles.card, bordered && styles.bordered, elevationMap[elevation], style];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
          baseStyle,
          hovered && styles.hover,
          pressed && styles.pressed,
        ]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={baseStyle}>{children}</View>;
}

export default React.memo(Card);

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.md },
  bordered: { borderWidth: 1, borderColor: colors.border },
  hover: { backgroundColor: colors.surfaceHover, borderColor: colors.borderStrong },
  pressed: { backgroundColor: colors.surfaceVariant },
});
