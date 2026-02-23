import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, touchTargetSize } from '../../theme/spacing';
import TextInput from '../common/TextInput';
import Button from '../common/Button';
import DateTimePicker from '../DateTimePicker';
import RecurrencePicker from '../RecurrencePicker';

type RecurrenceFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  interval: number;
  endDate?: Date;
}

interface Label {
  name: string;
  color: string;
}

interface QuickEventData {
  title: string;
  startTime: Date;
  endTime: Date;
  location?: string;
  notes?: string;
  recurrence?: RecurrenceRule;
  label?: Label;
}

interface QuickEventFormProps {
  onSubmit: (data: QuickEventData) => void;
  initialDate?: Date;
}

/**
 * Returns a smart default start time: the next rounded hour from now,
 * or from the provided initial date.
 */
const getSmartDefaults = (initialDate?: Date) => {
  const now = initialDate || new Date();
  const start = new Date(now);
  // Round up to next hour
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);

  const end = new Date(start);
  end.setHours(end.getHours() + 1); // 1 hour duration default

  return { start, end };
};

const QuickEventForm: React.FC<QuickEventFormProps> = ({
  onSubmit,
  initialDate,
}) => {
  const defaults = useMemo(() => getSmartDefaults(initialDate), [initialDate]);

  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState(defaults.start);
  const [endTime, setEndTime] = useState(defaults.end);
  const [showMore, setShowMore] = useState(false);
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceRule>({
    frequency: 'none',
    interval: 1,
  });

  const [titleError, setTitleError] = useState('');

  const handleStartTimeChange = (date: Date) => {
    setStartTime(date);
    // Auto-adjust end time if it's before or equal to start
    if (date >= endTime) {
      const newEnd = new Date(date);
      newEnd.setHours(newEnd.getHours() + 1);
      setEndTime(newEnd);
    }
  };

  const handleSubmit = () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError('Event title is required');
      return;
    }
    setTitleError('');

    const data: QuickEventData = {
      title: trimmedTitle,
      startTime,
      endTime,
    };

    if (location.trim()) data.location = location.trim();
    if (notes.trim()) data.notes = notes.trim();
    if (recurrence.frequency !== 'none') data.recurrence = recurrence;

    onSubmit(data);
  };

  return (
    <View style={styles.container}>
      {/* Title - always visible */}
      <TextInput
        label="Event Title"
        value={title}
        onChangeText={(text) => {
          setTitle(text);
          if (titleError) setTitleError('');
        }}
        error={titleError}
        placeholder="What's happening?"
        accessibilityLabel="Event title"
      />

      {/* Date/time pickers - always visible */}
      <DateTimePicker
        mode="datetime"
        value={startTime}
        onChange={handleStartTimeChange}
        label="Start"
      />
      <DateTimePicker
        mode="datetime"
        value={endTime}
        onChange={setEndTime}
        label="End"
        minimumDate={startTime}
      />

      {/* More details toggle */}
      <TouchableOpacity
        style={styles.moreToggle}
        onPress={() => setShowMore(!showMore)}
        accessibilityLabel={
          showMore ? 'Hide additional details' : 'Show additional details'
        }
        accessibilityRole="button"
      >
        <Text style={styles.moreToggleText}>
          {showMore ? 'Less details' : 'More details'}
        </Text>
        <Text style={styles.moreToggleArrow}>{showMore ? '^' : 'v'}</Text>
      </TouchableOpacity>

      {/* Expandable section */}
      {showMore && (
        <View style={styles.moreSection}>
          <TextInput
            label="Location"
            value={location}
            onChangeText={setLocation}
            placeholder="Where?"
            accessibilityLabel="Event location"
          />
          <TextInput
            label="Notes"
            value={notes}
            onChangeText={setNotes}
            placeholder="Additional notes..."
            multiline
            accessibilityLabel="Event notes"
          />
          <RecurrencePicker value={recurrence} onChange={setRecurrence} />
        </View>
      )}

      {/* Submit button */}
      <View style={styles.submitWrapper}>
        <Button
          title="Create Event"
          onPress={handleSubmit}
          variant="primary"
          fullWidth
          accessibilityLabel="Create event"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
  },
  moreToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: touchTargetSize,
    marginVertical: spacing.xs,
  },
  moreToggleText: {
    ...typography.body2,
    color: colors.primary,
    fontWeight: '600',
    marginRight: spacing.xs,
  },
  moreToggleArrow: {
    fontSize: 12,
    color: colors.primary,
  },
  moreSection: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  submitWrapper: {
    marginTop: spacing.md,
  },
});

export default QuickEventForm;
