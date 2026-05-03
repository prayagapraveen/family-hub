import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

interface MemberAvatarProps {
  name: string;
  color: string;
  emoji?: string;
  size?: 'small' | 'medium' | 'large';
  selected?: boolean;
  onPress?: () => void;
}

const dims = { small: 32, medium: 40, large: 56 };

function MemberAvatar({
  name,
  color,
  emoji,
  size = 'medium',
  selected = false,
  onPress,
}: MemberAvatarProps) {
  const d = dims[size];
  const avatar = (
    <View
      style={[
        styles.avatar,
        {
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: emoji ? color + '33' : color,
          borderWidth: emoji ? 2 : 0,
          borderColor: color,
        },
        selected && styles.selected,
      ]}
    >
      {emoji ? (
        <Text style={[styles.emoji, { fontSize: d * 0.55 }]}>{emoji}</Text>
      ) : (
        <Text style={[styles.letter, { fontSize: d * 0.4 }]}>{name.charAt(0).toUpperCase()}</Text>
      )}
    </View>
  );
  if (onPress)
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={{ minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center' }}
      >
        {avatar}
      </Pressable>
    );
  return avatar;
}

export default React.memo(MemberAvatar);

const styles = StyleSheet.create({
  avatar: { justifyContent: 'center', alignItems: 'center' },
  letter: { color: '#FFF', fontWeight: '600' },
  emoji: { textAlign: 'center', lineHeight: undefined },
  selected: { borderWidth: 3, borderColor: colors.primary },
});
