import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

interface ConflictBadgeProps {
  count: number;
  size?: 'small' | 'medium';
}

const sizeMap = {
  small: { container: 20, fontSize: 10 },
  medium: { container: 28, fontSize: 14 },
};

const ConflictBadge: React.FC<ConflictBadgeProps> = ({
  count,
  size = 'medium',
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  if (count <= 0) return null;

  const dimensions = sizeMap[size];

  return (
    <Animated.View
      style={[
        styles.badge,
        {
          width: dimensions.container,
          height: dimensions.container,
          borderRadius: dimensions.container / 2,
          transform: [{ scale: pulseAnim }],
        },
      ]}
      accessibilityLabel={`${count} conflict${count !== 1 ? 's' : ''}`}
      accessibilityRole="text"
    >
      <Text style={[styles.text, { fontSize: dimensions.fontSize }]}>
        {count}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  badge: {
    backgroundColor: colors.conflict,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: colors.textOnPrimary,
    fontWeight: '700',
  },
});

export default ConflictBadge;
