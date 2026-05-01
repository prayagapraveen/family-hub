import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Button from '../common/Button';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface Props { message: string; onRetry?: () => void }

export default function ErrorState({ message, onRetry }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <View style={styles.actionWrap}>
          <Button title="Retry" variant="outline" onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  message: { ...typography.body1, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg, maxWidth: 360 },
  actionWrap: { marginTop: spacing.sm },
});
