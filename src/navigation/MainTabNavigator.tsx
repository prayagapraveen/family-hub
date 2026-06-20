import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { MainTabParamList } from './types';
import { CalendarStackNavigator } from './CalendarStackNavigator';
import { ShoppingStackNavigator } from './ShoppingStackNavigator';
import { SpendingStackNavigator } from './SpendingStackNavigator';
import { PickupsStackNavigator } from './PickupsStackNavigator';
import { HealthStackNavigator } from './HealthStackNavigator';
import { WishlistStackNavigator } from './WishlistStackNavigator';
import { ChoresStackNavigator } from './ChoresStackNavigator';
import { FamilyStackNavigator } from './FamilyStackNavigator';
import { SettingsStackNavigator } from './SettingsStackNavigator';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { SideRailTabBar, SIDE_RAIL_WIDTH } from './SideRailTabBar';
import { colors } from '../theme/colors';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  const bp = useBreakpoint();
  const isWide = bp !== 'mobile';
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      tabBar={isWide ? (props) => <SideRailTabBar {...props} /> : undefined}
      sceneContainerStyle={isWide ? { paddingLeft: SIDE_RAIL_WIDTH } : undefined}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: isWide
          ? { display: 'none' }
          : { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingBottom: 10, paddingTop: 10 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen name="CalendarTab" component={CalendarStackNavigator}
        options={{ tabBarLabel: t('tabs.calendar'), tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📅</Text> }} />
      <Tab.Screen name="ShoppingTab" component={ShoppingStackNavigator}
        options={{ tabBarLabel: t('tabs.shopping'), tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🛒</Text> }} />
      <Tab.Screen name="SpendingTab" component={SpendingStackNavigator}
        options={{ tabBarLabel: t('tabs.spending'), tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>💸</Text> }} />
      <Tab.Screen name="PickupsTab" component={PickupsStackNavigator}
        options={{ tabBarLabel: t('pickups.title'), tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🚗</Text> }} />
      <Tab.Screen name="HealthTab" component={HealthStackNavigator}
        options={{ tabBarLabel: t('health.title'), tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>❤️</Text> }} />
      <Tab.Screen name="WishlistTab" component={WishlistStackNavigator}
        options={{ tabBarLabel: t('wishlist.title'), tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>⭐</Text> }} />
      <Tab.Screen name="ChoresTab" component={ChoresStackNavigator}
        options={{ tabBarLabel: t('tabs.chores'), tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🧹</Text> }} />
      {/* Family is reached from the side-rail brand chip (desktop) and the
          Settings → Family row, not a tab — but stays registered + navigable. */}
      <Tab.Screen name="FamilyTab" component={FamilyStackNavigator}
        options={{ tabBarLabel: t('tabs.family'), tabBarButton: () => null, tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>👨‍👩‍👧</Text> }} />
      <Tab.Screen name="SettingsTab" component={SettingsStackNavigator}
        options={{ tabBarLabel: t('tabs.settings'), tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>⚙️</Text> }} />
    </Tab.Navigator>
  );
}
