import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface EventCardProps {
  event: { id: string; title: string; startTime: string; endTime: string; location?: string };
  memberName: string;
  memberColor: string;
  onPress: () => void;
  showConflict?: boolean;
}

function EventCard({ event, memberName, memberColor, onPress, showConflict = false }: EventCardProps) {
  const start = new Date(event.startTime);
  const end = new Date(event.endTime);
  const fmt = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  return (
    <TouchableOpacity
      style={[styles.card, { borderLeftColor: memberColor }]}
      onPress={onPress}
      accessibilityLabel={`${event.title} by ${memberName}`}
      accessibilityRole="button"
    >
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>{event.title}</Text>
        {showConflict && <View style={styles.badge}><Text style={styles.badgeText}>!</Text></View>}
      </View>
      <Text style={styles.time}>{fmt(start)} - {fmt(end)}</Text>
      {event.location && <Text style={styles.location} numberOfLines={1}>{event.location}</Text>}
      <Text style={[styles.member, { color: memberColor }]}>{memberName}</Text>
    </TouchableOpacity>
  );
}

export default React.memo(EventCard);

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFF', borderRadius: 8, borderLeftWidth: 4, padding: 16, marginBottom: 8, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '600', color: '#212121', flex: 1 },
  time: { fontSize: 14, color: '#757575', marginTop: 2 },
  location: { fontSize: 13, color: '#757575', marginTop: 2 },
  member: { fontSize: 12, fontWeight: '500', marginTop: 4 },
  badge: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#FF5252', justifyContent: 'center', alignItems: 'center' },
  badgeText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
});
