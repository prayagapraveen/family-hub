import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Button from '../common/Button';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface Props { title: string; message: string; actionLabel?: string; onAction?: () => void }

export default function EmptyState({ title, message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <View style={styles.actionWrap}>
          <Button title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  title: { ...typography.h2, color: colors.text, marginBottom: spacing.sm, textAlign: 'center' },
  message: { ...typography.body1, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg, maxWidth: 360 },
  actionWrap: { marginTop: spacing.sm },
});
