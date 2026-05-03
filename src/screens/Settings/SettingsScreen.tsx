import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { SettingsStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { signOut } from '../../store/slices/authSlice';
import { updateDefaultView } from '../../store/slices/settingsSlice';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

type SettingsNav = NativeStackNavigationProp<SettingsStackParamList, 'SettingsMain'>;
const VIEWS = ['day', 'week', 'month'] as const;

export default function SettingsScreen() {
  const navigation = useNavigation<SettingsNav>();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const defaultView = useAppSelector((state) => state.settings.defaultCalendarView);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => dispatch(signOut()) },
    ]);
  };

  const NavRow = ({ label, onPress }: { label: string; onPress: () => void }) => (
    <TouchableOpacity style={styles.navRow} onPress={onPress} accessibilityRole="button">
      <Text style={styles.navLabel}>{label}</Text>
      <Text style={styles.chevron}>{'>'}</Text>
    </TouchableOpacity>
  );

  return (
    <ResponsiveContainer style={styles.container}>
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {/* Profile section */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Profile</Text>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.displayName?.charAt(0)?.toUpperCase() || '?'}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.displayName || 'User'}</Text>
            <Text style={styles.profileEmail}>{user?.email || ''}</Text>
          </View>
        </View>
      </View>

      {/* Preferences */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Preferences</Text>
        <NavRow label="Notification Preferences" onPress={() => navigation.navigate('NotificationPrefs')} />
        <NavRow label="Theme" onPress={() => navigation.navigate('ThemeSettings')} />
        <NavRow label="Labels" onPress={() => navigation.navigate('Labels')} />
        <NavRow label="Title presets" onPress={() => navigation.navigate('TitlePresets')} />
      </View>

      {/* Default calendar view */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Default Calendar View</Text>
        <View style={styles.viewRow}>
          {VIEWS.map((view) => (
            <TouchableOpacity
              key={view}
              style={[styles.viewBtn, defaultView === view && styles.viewBtnActive]}
              onPress={() => dispatch(updateDefaultView(view))}
            >
              <Text style={[styles.viewBtnText, defaultView === view && styles.viewBtnTextActive]}>
                {view.charAt(0).toUpperCase() + view.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Sign out */}
      <View style={styles.signOutSection}>
        <Button title="Sign Out" onPress={handleSignOut} variant="outline" fullWidth />
      </View>
    </ScrollView>
    </ResponsiveContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  section: { marginBottom: spacing.xl },
  sectionHeader: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: spacing.sm },
  profileCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 20, fontWeight: '700', color: colors.textOnPrimary },
  profileInfo: { marginLeft: spacing.md },
  profileName: { fontSize: 18, fontWeight: '600', color: colors.text },
  profileEmail: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.md, marginBottom: spacing.xs, minHeight: 48 },
  navLabel: { fontSize: 16, color: colors.text },
  chevron: { fontSize: 16, color: colors.textSecondary },
  viewRow: { flexDirection: 'row' },
  viewBtn: { flex: 1, paddingVertical: spacing.sm, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', marginRight: spacing.xs },
  viewBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  viewBtnText: { fontSize: 14, fontWeight: '500', color: colors.text },
  viewBtnTextActive: { color: colors.textOnPrimary },
  signOutSection: { marginTop: spacing.xl },
});
