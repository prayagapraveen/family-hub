import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { CURATED_EMOJIS } from '../../utils/defaultEmojis';

interface EmojiPickerProps {
  value?: string;
  onChange: (emoji: string) => void;
  emojis?: readonly string[];
}

export function EmojiPicker({ value, onChange, emojis = CURATED_EMOJIS }: EmojiPickerProps) {
  return (
    <View style={styles.grid}>
      {emojis.map((emoji) => {
        const active = value === emoji;
        return (
          <Pressable
            key={emoji}
            onPress={() => onChange(emoji)}
            accessibilityRole="button"
            accessibilityLabel={`Emoji ${emoji}`}
            accessibilityState={active ? { selected: true } : {}}
            style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
              styles.cell,
              active && styles.cellActive,
              hovered && !active && styles.cellHover,
              pressed && { transform: [{ scale: 0.92 }] },
            ]}
          >
            <Text style={styles.emoji}>{emoji}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  cell: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cellHover: { backgroundColor: colors.surfaceHover, borderColor: colors.borderStrong },
  cellActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary, borderWidth: 2 },
  emoji: { fontSize: 22 },
});
