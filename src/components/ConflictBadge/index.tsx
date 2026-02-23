import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface ConflictBadgeProps { count: number; size?: 'small' | 'medium' }

function ConflictBadge({ count, size = 'medium' }: ConflictBadgeProps) {
  if (count === 0) return null;
  const dim = size === 'small' ? 18 : 24;
  return (
    <View style={[styles.badge, { width: dim, height: dim, borderRadius: dim / 2 }]} accessibilityLabel={`${count} conflicts`}>
      <Text style={[styles.text, { fontSize: size === 'small' ? 10 : 12 }]}>{count}</Text>
    </View>
  );
}

export default React.memo(ConflictBadge);

const styles = StyleSheet.create({
  badge: { backgroundColor: '#FF5252', justifyContent: 'center', alignItems: 'center' },
  text: { color: '#FFF', fontWeight: '700' },
});
