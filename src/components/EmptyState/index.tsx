import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props { title: string; message: string; actionLabel?: string; onAction?: () => void }

export default function EmptyState({ title, message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction && <TouchableOpacity onPress={onAction} style={styles.button}><Text style={styles.buttonText}>{actionLabel}</Text></TouchableOpacity>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  title: { fontSize: 20, fontWeight: '600', color: '#212121', marginBottom: 8 },
  message: { fontSize: 14, color: '#757575', textAlign: 'center', marginBottom: 24 },
  button: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8, backgroundColor: '#1976D2' },
  buttonText: { color: '#FFF', fontWeight: '600' },
});
