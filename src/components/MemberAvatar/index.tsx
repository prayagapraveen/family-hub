import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

interface MemberAvatarProps {
  name: string;
  color: string;
  size?: 'small' | 'medium' | 'large';
  selected?: boolean;
}

const sizeMap = {
  small: { container: 32, fontSize: 14, borderWidth: 2 },
  medium: { container: 44, fontSize: 18, borderWidth: 3 },
  large: { container: 56, fontSize: 24, borderWidth: 3 },
};

const MemberAvatar: React.FC<MemberAvatarProps> = React.memo(
  ({ name, color, size = 'medium', selected = false }) => {
    const initial = name.charAt(0).toUpperCase();
    const dimensions = sizeMap[size];

    return (
      <View
        style={[
          styles.container,
          {
            width: dimensions.container,
            height: dimensions.container,
            borderRadius: dimensions.container / 2,
            backgroundColor: color,
          },
          selected && {
            borderWidth: dimensions.borderWidth,
            borderColor: colors.primary,
          },
        ]}
        accessibilityLabel={`${name}${selected ? ', selected' : ''}`}
        accessibilityRole="image"
      >
        <Text
          style={[
            styles.initial,
            { fontSize: dimensions.fontSize },
          ]}
        >
          {initial}
        </Text>
      </View>
    );
  },
);

MemberAvatar.displayName = 'MemberAvatar';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    color: colors.textOnPrimary,
    fontWeight: '700',
  },
});

export default MemberAvatar;
