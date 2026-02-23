import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface MemberAvatarProps { name: string; color: string; size?: 'small' | 'medium' | 'large'; selected?: boolean; onPress?: () => void }
const dims = { small: 32, medium: 40, large: 56 };

function MemberAvatar({ name, color, size = 'medium', selected = false, onPress }: MemberAvatarProps) {
  const d = dims[size];
  const avatar = (
    <View style={[styles.avatar, { width: d, height: d, borderRadius: d / 2, backgroundColor: color }, selected && styles.selected]}>
      <Text style={[styles.letter, { fontSize: d * 0.4 }]}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
  if (onPress) return <TouchableOpacity onPress={onPress} style={{ minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center' }}>{avatar}</TouchableOpacity>;
  return avatar;
}

export default React.memo(MemberAvatar);

const styles = StyleSheet.create({
  avatar: { justifyContent: 'center', alignItems: 'center' },
  letter: { color: '#FFF', fontWeight: '600' },
  selected: { borderWidth: 3, borderColor: '#1976D2' },
});
