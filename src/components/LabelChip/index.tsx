import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props { label: { name: string; color: string }; selected?: boolean; onPress?: () => void }

function LabelChip({ label, selected = false, onPress }: Props) {
  return (
    <TouchableOpacity
      style={[styles.chip, { backgroundColor: selected ? label.color : '#F5F5F5', borderColor: label.color }]}
      onPress={onPress}
      accessibilityLabel={label.name}
      accessibilityRole="button"
    >
      <Text style={[styles.text, { color: selected ? '#FFF' : label.color }]}>{label.name}</Text>
    </TouchableOpacity>
  );
}

export default React.memo(LabelChip);

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, marginRight: 8, minHeight: 32 },
  text: { fontSize: 12, fontWeight: '600' },
});
