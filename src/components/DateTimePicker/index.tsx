import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Platform,
  StyleSheet,
  Modal,
} from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, touchTargetSize } from '../../theme/spacing';
import Button from '../common/Button';

type PickerMode = 'date' | 'time' | 'datetime';

interface DateTimePickerProps {
  mode: PickerMode;
  value: Date;
  onChange: (date: Date) => void;
  label?: string;
  minimumDate?: Date;
}

const formatDate = (date: Date): string => {
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
};

const formatTime = (date: Date): string => {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  const displayMinutes = minutes.toString().padStart(2, '0');
  return `${displayHours}:${displayMinutes} ${ampm}`;
};

const formatDisplay = (date: Date, mode: PickerMode): string => {
  if (mode === 'date') return formatDate(date);
  if (mode === 'time') return formatTime(date);
  return `${formatDate(date)} ${formatTime(date)}`;
};

/**
 * Cross-platform DateTimePicker.
 *
 * This component renders a touchable field showing the formatted date/time.
 * On press it opens a modal with basic increment/decrement controls.
 *
 * For a production app, you would integrate @react-native-community/datetimepicker
 * which shows the native platform picker. This implementation provides a
 * functional placeholder that works cross-platform without extra native deps.
 */
const DateTimePicker: React.FC<DateTimePickerProps> = ({
  mode,
  value,
  onChange,
  label,
  minimumDate,
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [tempDate, setTempDate] = useState(value);

  const handleOpen = () => {
    setTempDate(value);
    setShowPicker(true);
  };

  const handleConfirm = () => {
    const finalDate =
      minimumDate && tempDate < minimumDate ? minimumDate : tempDate;
    onChange(finalDate);
    setShowPicker(false);
  };

  const adjustDate = (field: 'year' | 'month' | 'day' | 'hour' | 'minute', delta: number) => {
    const d = new Date(tempDate);
    switch (field) {
      case 'year':
        d.setFullYear(d.getFullYear() + delta);
        break;
      case 'month':
        d.setMonth(d.getMonth() + delta);
        break;
      case 'day':
        d.setDate(d.getDate() + delta);
        break;
      case 'hour':
        d.setHours(d.getHours() + delta);
        break;
      case 'minute':
        d.setMinutes(d.getMinutes() + delta * 15);
        break;
    }
    setTempDate(d);
  };

  const renderAdjuster = (labelText: string, field: 'year' | 'month' | 'day' | 'hour' | 'minute', displayValue: string) => (
    <View style={styles.adjuster} key={field}>
      <Text style={styles.adjusterLabel}>{labelText}</Text>
      <View style={styles.adjusterRow}>
        <TouchableOpacity
          style={styles.adjusterButton}
          onPress={() => adjustDate(field, -1)}
          accessibilityLabel={`Decrease ${labelText}`}
          accessibilityRole="button"
        >
          <Text style={styles.adjusterButtonText}>-</Text>
        </TouchableOpacity>
        <Text style={styles.adjusterValue}>{displayValue}</Text>
        <TouchableOpacity
          style={styles.adjusterButton}
          onPress={() => adjustDate(field, 1)}
          accessibilityLabel={`Increase ${labelText}`}
          accessibilityRole="button"
        >
          <Text style={styles.adjusterButtonText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const showDate = mode === 'date' || mode === 'datetime';
  const showTime = mode === 'time' || mode === 'datetime';

  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity
        style={styles.field}
        onPress={handleOpen}
        accessibilityLabel={`${label || 'Date time picker'}: ${formatDisplay(value, mode)}`}
        accessibilityRole="button"
      >
        <Text style={styles.fieldText}>{formatDisplay(value, mode)}</Text>
      </TouchableOpacity>

      <Modal
        visible={showPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {label || 'Select'} {mode === 'datetime' ? 'Date & Time' : mode === 'date' ? 'Date' : 'Time'}
            </Text>

            <View style={styles.adjustersContainer}>
              {showDate && (
                <>
                  {renderAdjuster('Month', 'month', months[tempDate.getMonth()])}
                  {renderAdjuster('Day', 'day', tempDate.getDate().toString())}
                  {renderAdjuster('Year', 'year', tempDate.getFullYear().toString())}
                </>
              )}
              {showTime && (
                <>
                  {renderAdjuster('Hour', 'hour', formatTime(tempDate).split(':')[0])}
                  {renderAdjuster('Min', 'minute', tempDate.getMinutes().toString().padStart(2, '0'))}
                </>
              )}
            </View>

            <Text style={styles.previewText}>{formatDisplay(tempDate, mode)}</Text>

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setShowPicker(false)}
                variant="text"
              />
              <Button title="Confirm" onPress={handleConfirm} variant="primary" />
            </View>
          </View>
        </View>
      </Modal>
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
  field: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.surface,
    minHeight: touchTargetSize,
    justifyContent: 'center',
  },
  fieldText: {
    ...typography.body1,
    color: colors.text,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    width: '100%',
    maxWidth: 360,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  adjustersContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  adjuster: {
    alignItems: 'center',
    minWidth: 60,
  },
  adjusterLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  adjusterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  adjusterButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adjusterButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.primary,
  },
  adjusterValue: {
    ...typography.subtitle1,
    color: colors.text,
    minWidth: 36,
    textAlign: 'center',
  },
  previewText: {
    ...typography.body1,
    color: colors.primary,
    textAlign: 'center',
    marginVertical: spacing.md,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
});

export default DateTimePicker;
