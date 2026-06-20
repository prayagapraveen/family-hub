import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { SettingsStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { signOut } from '../../store/slices/authSlice';
import { selectFamily, selectMembers } from '../../store/slices/familySlice';
import { updateDefaultView, updateTranslateBillItems } from '../../store/slices/settingsSlice';
import { confirmDestructive } from '../../utils/confirm';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

type SettingsNav = NativeStackNavigationProp<SettingsStackParamList, 'SettingsMain'>;
const VIEWS = ['day', 'week', 'month'] as const;

export default function SettingsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<SettingsNav>();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const family = useAppSelector(selectFamily);
  const members = useAppSelector(selectMembers);
  const defaultView = useAppSelector((state) => state.settings.defaultCalendarView);
  const translateBillItems = useAppSelector((state) => state.settings.translateBillItems);

  // Family lives off a sibling tab (FamilyTab), not the Settings stack.
  const openFamily = () => navigation.getParent()?.navigate('FamilyTab' as never);

  const handleSignOut = () =>
    confirmDestructive(t('settings.signOut'), t('settings.signOutConfirm'), () => dispatch(signOut()), t('settings.signOut'));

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
        <Text style={styles.sectionHeader}>{t('settings.profile')}</Text>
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

      {/* Family */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>{t('tabs.family')}</Text>
        <TouchableOpacity style={styles.familyCard} onPress={openFamily} accessibilityRole="button">
          <View style={styles.familyEmojiWrap}>
            <Text style={styles.familyEmoji}>👨‍👩‍👧</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName} numberOfLines={1}>{family?.name || t('tabs.family')}</Text>
            <Text style={styles.profileEmail}>{members.length} {t('family.members')}</Text>
          </View>
          <Text style={styles.chevron}>{'>'}</Text>
        </TouchableOpacity>
      </View>

      {/* Preferences */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>{t('settings.preferences')}</Text>
        <NavRow label={t('settings.notifications')} onPress={() => navigation.navigate('NotificationPrefs')} />
        <NavRow label={t('settings.theme')} onPress={() => navigation.navigate('ThemeSettings')} />
        <NavRow label={t('settings.labels')} onPress={() => navigation.navigate('Labels')} />
        <NavRow label={t('settings.titlePresets')} onPress={() => navigation.navigate('TitlePresets')} />
        <NavRow label={t('settings.language')} onPress={() => navigation.navigate('Language')} />
        <View style={styles.toggleRow}>
          <Text style={styles.navLabel}>{t('settings.translateBillItems')}</Text>
          <Switch
            value={translateBillItems}
            onValueChange={(v) => {
              dispatch(updateTranslateBillItems(v));
            }}
            trackColor={{ false: colors.border, true: colors.primary + '80' }}
            thumbColor={translateBillItems ? colors.primary : '#f4f3f4'}
          />
        </View>
      </View>

      {/* Default calendar view */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>{t('settings.defaultView')}</Text>
        <View style={styles.viewRow}>
          {VIEWS.map((view) => (
            <TouchableOpacity
              key={view}
              style={[styles.viewBtn, defaultView === view && styles.viewBtnActive]}
              onPress={() => dispatch(updateDefaultView(view))}
            >
              <Text style={[styles.viewBtnText, defaultView === view && styles.viewBtnTextActive]}>
                {t(`settings.view${view.charAt(0).toUpperCase()}${view.slice(1)}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Sign out */}
      <View style={styles.signOutSection}>
        <Button title={t('settings.signOut')} onPress={handleSignOut} variant="outline" fullWidth />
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
  familyCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md, minHeight: 48 },
  familyEmojiWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceVariant, justifyContent: 'center', alignItems: 'center' },
  familyEmoji: { fontSize: 24 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 20, fontWeight: '700', color: colors.textOnPrimary },
  profileInfo: { marginLeft: spacing.md, flex: 1 },
  profileName: { fontSize: 18, fontWeight: '600', color: colors.text },
  profileEmail: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.md, marginBottom: spacing.xs, minHeight: 48 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.xs, minHeight: 48 },
  navLabel: { fontSize: 16, color: colors.text },
  chevron: { fontSize: 16, color: colors.textSecondary },
  viewRow: { flexDirection: 'row' },
  viewBtn: { flex: 1, paddingVertical: spacing.sm, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', marginRight: spacing.xs },
  viewBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  viewBtnText: { fontSize: 14, fontWeight: '500', color: colors.text },
  viewBtnTextActive: { color: colors.textOnPrimary },
  signOutSection: { marginTop: spacing.xl },
});
