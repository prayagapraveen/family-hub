import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, touchTargetSize } from '../../theme/spacing';

interface Label {
  name: string;
  color: string;
}

interface LabelChipProps {
  label: Label;
  selected?: boolean;
  onPress?: () => void;
}

const LabelChip: React.FC<LabelChipProps> = React.memo(
  ({ label, selected = false, onPress }) => {
    return (
      <TouchableOpacity
        style={[
          styles.chip,
          { borderColor: label.color },
          selected && { backgroundColor: label.color },
        ]}
        onPress={onPress}
        activeOpacity={0.7}
        disabled={!onPress}
        accessibilityLabel={`${label.name}${selected ? ', selected' : ''}`}
        accessibilityRole="button"
        accessibilityState={{ selected }}
      >
        <Text
          style={[
            styles.text,
            { color: selected ? colors.textOnPrimary : label.color },
          ]}
        >
          {label.name}
        </Text>
      </TouchableOpacity>
    );
  },
);

LabelChip.displayName = 'LabelChip';

const styles = StyleSheet.create({
  chip: {
    minHeight: touchTargetSize,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    marginVertical: spacing.xs,
  },
  text: {
    ...typography.caption,
    fontWeight: '600',
  },
});

export default LabelChip;
