import React from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  elevation?: 0 | 1 | 2 | 3;
}

function Card({ children, style, onPress, elevation = 1 }: CardProps) {
  const cardStyle = [styles.card, shadows[elevation], style];
  if (onPress) {
    return <TouchableOpacity style={cardStyle} onPress={onPress} accessibilityRole="button">{children}</TouchableOpacity>;
  }
  return <View style={cardStyle}>{children}</View>;
}

export default React.memo(Card);

const shadows: Record<number, ViewStyle> = {
  0: {},
  1: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  2: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4, elevation: 4 },
  3: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 8 },
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md },
});
