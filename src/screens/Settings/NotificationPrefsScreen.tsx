import { View, Text, StyleSheet } from 'react-native';

export default function NotificationPrefsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notification Preferences</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FAFAFA' },
  title: { fontSize: 24, fontWeight: '600', color: '#212121' },
});
