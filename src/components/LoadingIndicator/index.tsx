import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

interface Props { size?: 'small' | 'large'; color?: string; message?: string }

export default function LoadingIndicator({ size = 'large', color = '#1976D2', message }: Props) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size={size} color={color} />
      {message && <Text style={styles.message}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  message: { marginTop: 16, fontSize: 14, color: '#757575' },
});
