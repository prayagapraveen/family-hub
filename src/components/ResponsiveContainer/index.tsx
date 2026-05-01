import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useBreakpoint } from '../../hooks/useBreakpoint';

interface ResponsiveContainerProps {
  children: React.ReactNode;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
}

export function ResponsiveContainer({
  children,
  maxWidth = 720,
  style,
}: ResponsiveContainerProps) {
  const bp = useBreakpoint();
  const constrained = bp !== 'mobile';
  return (
    <View style={[styles.outer, style]}>
      <View style={[styles.inner, constrained && { maxWidth, width: '100%' }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  inner: { flex: 1, width: '100%' },
});
