import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
} from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, touchTargetSize } from '../../theme/spacing';
import TextInput from '../common/TextInput';
import DateTimePicker from '../DateTimePicker';
import Button from '../common/Button';

type RecurrenceFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  interval: number;
  endDate?: Date;
}

interface RecurrencePickerProps {
  value: RecurrenceRule;
  onChange: (rule: RecurrenceRule) => void;
}

const frequencyOptions: { value: RecurrenceFrequency; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

const frequencyUnitLabels: Record<RecurrenceFrequency, string> = {
  none: '',
  daily: 'day(s)',
  weekly: 'week(s)',
  monthly: 'month(s)',
  yearly: 'year(s)',
};

const RecurrencePicker: React.FC<RecurrencePickerProps> = ({
  value,
  onChange,
}) => {
  const [showDropdown, setShowDropdown] = useState(false);

  const selectedOption = frequencyOptions.find(
    (o) => o.value === value.frequency,
  );

  const handleFrequencyChange = (frequency: RecurrenceFrequency) => {
    onChange({
      ...value,
      frequency,
      interval: frequency === 'none' ? 0 : Math.max(value.interval, 1),
    });
    setShowDropdown(false);
  };

  const handleIntervalChange = (text: string) => {
    const num = parseInt(text, 10);
    if (!isNaN(num) && num > 0) {
      onChange({ ...value, interval: num });
    } else if (text === '') {
      onChange({ ...value, interval: 1 });
    }
  };

  const handleEndDateChange = (date: Date) => {
    onChange({ ...value, endDate: date });
  };

  const toggleEndDate = () => {
    if (value.endDate) {
      onChange({ ...value, endDate: undefined });
    } else {
      const defaultEnd = new Date();
      defaultEnd.setMonth(defaultEnd.getMonth() + 3);
      onChange({ ...value, endDate: defaultEnd });
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Recurrence</Text>

      {/* Frequency selector */}
      <TouchableOpacity
        style={styles.selector}
        onPress={() => setShowDropdown(true)}
        accessibilityLabel={`Recurrence: ${selectedOption?.label || 'None'}`}
        accessibilityRole="button"
      >
        <Text style={styles.selectorText}>
          {selectedOption?.label || 'None'}
        </Text>
        <Text style={styles.selectorArrow}>v</Text>
      </TouchableOpacity>

      {/* Dropdown modal */}
      <Modal
        visible={showDropdown}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDropdown(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowDropdown(false)}
        >
          <View style={styles.dropdownContainer}>
            <FlatList
              data={frequencyOptions}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.dropdownItem,
                    item.value === value.frequency &&
                      styles.dropdownItemSelected,
                  ]}
                  onPress={() => handleFrequencyChange(item.value)}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: item.value === value.frequency,
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownItemText,
                      item.value === value.frequency &&
                        styles.dropdownItemTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Interval and end date (only when frequency is not none) */}
      {value.frequency !== 'none' && (
        <View style={styles.detailsContainer}>
          <View style={styles.intervalRow}>
            <Text style={styles.intervalLabel}>Every</Text>
            <View style={styles.intervalInputWrapper}>
              <TextInput
                label="Interval"
                value={value.interval.toString()}
                onChangeText={handleIntervalChange}
                keyboardType="number-pad"
                accessibilityLabel="Recurrence interval"
              />
            </View>
            <Text style={styles.intervalUnit}>
              {frequencyUnitLabels[value.frequency]}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.endDateToggle}
            onPress={toggleEndDate}
            accessibilityLabel={
              value.endDate ? 'Remove end date' : 'Add end date'
            }
            accessibilityRole="button"
          >
            <Text style={styles.endDateToggleText}>
              {value.endDate ? 'Remove end date' : 'Add end date'}
            </Text>
          </TouchableOpacity>

          {value.endDate && (
            <DateTimePicker
              mode="date"
              value={value.endDate}
              onChange={handleEndDateChange}
              label="End Date"
              minimumDate={new Date()}
            />
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.surface,
    minHeight: touchTargetSize,
  },
  selectorText: {
    ...typography.body1,
    color: colors.text,
  },
  selectorArrow: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  dropdownContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    width: '80%',
    maxWidth: 300,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    minHeight: touchTargetSize,
    justifyContent: 'center',
  },
  dropdownItemSelected: {
    backgroundColor: colors.surfaceVariant,
  },
  dropdownItemText: {
    ...typography.body1,
    color: colors.text,
  },
  dropdownItemTextSelected: {
    color: colors.primary,
    fontWeight: '600',
  },
  detailsContainer: {
    marginTop: spacing.md,
    paddingLeft: spacing.sm,
  },
  intervalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  intervalLabel: {
    ...typography.body2,
    color: colors.textSecondary,
    marginRight: spacing.sm,
  },
  intervalInputWrapper: {
    width: 64,
    marginRight: spacing.sm,
  },
  intervalUnit: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  endDateToggle: {
    minHeight: touchTargetSize,
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  endDateToggleText: {
    ...typography.body2,
    color: colors.primary,
    fontWeight: '600',
  },
});

export default RecurrencePicker;
