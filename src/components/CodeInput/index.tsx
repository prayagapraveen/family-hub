import React, { useEffect, useMemo, useRef } from 'react';
import {
  View,
  TextInput as RNTextInput,
  StyleSheet,
  Platform,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface CodeInputProps {
  value: string;
  onChange: (next: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  error?: boolean;
  autoFocus?: boolean;
}

export function CodeInput({
  value,
  onChange,
  onComplete,
  length = 6,
  error = false,
  autoFocus = true,
}: CodeInputProps) {
  const refs = useRef<Array<RNTextInput | null>>([]);
  const digits = useMemo(() => {
    const arr: string[] = [];
    for (let i = 0; i < length; i++) arr.push(value[i] ?? '');
    return arr;
  }, [value, length]);

  useEffect(() => {
    if (autoFocus && refs.current[0]) {
      // Defer to next tick so layout is mounted on web.
      const t = setTimeout(() => refs.current[0]?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [autoFocus]);

  const setDigit = (index: number, char: string) => {
    const cleaned = char.replace(/\D/g, '');
    if (!cleaned) {
      const next = (value.slice(0, index) + value.slice(index + 1)).slice(0, length);
      onChange(next);
      return;
    }
    if (cleaned.length > 1) {
      // Paste case: distribute starting from index.
      const merged = (value.slice(0, index) + cleaned).slice(0, length);
      onChange(merged);
      const targetIndex = Math.min(merged.length, length - 1);
      refs.current[targetIndex]?.focus();
      if (merged.length === length && onComplete) onComplete(merged);
      return;
    }
    const arr = digits.slice();
    arr[index] = cleaned;
    const merged = arr.join('').slice(0, length);
    onChange(merged);
    if (index < length - 1) refs.current[index + 1]?.focus();
    if (merged.length === length && onComplete) onComplete(merged);
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number,
  ) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      const prevIndex = index - 1;
      const arr = digits.slice();
      arr[prevIndex] = '';
      onChange(arr.join(''));
      refs.current[prevIndex]?.focus();
    }
  };

  return (
    <View style={styles.row} accessibilityLabel="6-digit family code">
      {digits.map((d, i) => (
        <RNTextInput
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          onChangeText={(t) => setDigit(i, t)}
          onKeyPress={(e) => handleKeyPress(e, i)}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={i === 0 ? length : 1}
          textContentType="oneTimeCode"
          autoComplete={Platform.OS === 'web' ? 'one-time-code' : undefined}
          style={[
            styles.box,
            d ? styles.boxFilled : null,
            error ? styles.boxError : null,
            Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
          ]}
          accessibilityLabel={`Digit ${i + 1}`}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'center' },
  box: {
    ...typography.h2,
    width: 44,
    height: 56,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    textAlign: 'center',
  },
  boxFilled: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  boxError: { borderColor: colors.error, backgroundColor: colors.errorSoft },
});
