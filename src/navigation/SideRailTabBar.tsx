import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '../store/hooks';
import { selectFamily, selectMembers } from '../store/slices/familySlice';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

export const SIDE_RAIL_WIDTH = 240;

export function SideRailTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { t } = useTranslation();
  const family = useAppSelector(selectFamily);
  const members = useAppSelector(selectMembers);
  const familyName = family?.name || t('tabs.family');
  const familyFocused = state.routes[state.index]?.name === 'FamilyTab';

  return (
    <View style={styles.rail}>
      <Text style={styles.appName}>Family Hub</Text>
      {/* Brand chip = the current family; tap to manage it. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={familyName}
        accessibilityState={familyFocused ? { selected: true } : {}}
        onPress={() => navigation.navigate('FamilyTab' as never)}
        style={[styles.familyChip, familyFocused && styles.familyChipActive]}
      >
        <Text style={styles.familyEmoji}>👨‍👩‍👧</Text>
        <View style={styles.familyInfo}>
          <Text style={[styles.familyName, familyFocused && styles.familyNameActive]} numberOfLines={1}>
            {familyName}
          </Text>
          <Text style={styles.familyMeta} numberOfLines={1}>
            {members.length} {t('family.members')}
          </Text>
        </View>
      </Pressable>
      <View style={styles.items}>
        {state.routes.map((route, index) => {
          if (route.name === 'FamilyTab') return null; // shown as the brand chip above
          const { options } = descriptors[route.key];
          const label =
            options.tabBarLabel !== undefined
              ? (options.tabBarLabel as string)
              : options.title !== undefined
              ? options.title
              : route.name;
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name as never);
            }
          };

          const icon =
            typeof options.tabBarIcon === 'function'
              ? options.tabBarIcon({
                  focused: isFocused,
                  color: isFocused ? colors.primary : colors.textSecondary,
                  size: 22,
                })
              : null;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={typeof label === 'string' ? label : undefined}
              onPress={onPress}
              style={[styles.item, isFocused && styles.itemActive]}
            >
              <View style={styles.iconWrap}>{icon}</View>
              <Text style={[styles.label, isFocused && styles.labelActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SIDE_RAIL_WIDTH,
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  appName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  familyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.lg,
    minHeight: 48,
  },
  familyChipActive: { backgroundColor: colors.surfaceVariant },
  familyEmoji: { fontSize: 22, marginRight: spacing.sm },
  familyInfo: { flex: 1 },
  familyName: { fontSize: 15, fontWeight: '700', color: colors.text },
  familyNameActive: { color: colors.primary },
  familyMeta: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  items: { flex: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.xs,
    minHeight: 48,
  },
  itemActive: { backgroundColor: colors.surfaceVariant },
  iconWrap: { width: 28, alignItems: 'center', marginRight: spacing.sm },
  label: { fontSize: 15, color: colors.textSecondary, fontWeight: '500' },
  labelActive: { color: colors.primary, fontWeight: '700' },
});
