import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import type { MainTabParamList } from './types';
import { CalendarStackNavigator } from './CalendarStackNavigator';
import { ShoppingStackNavigator } from './ShoppingStackNavigator';
import { SpendingStackNavigator } from './SpendingStackNavigator';
import { FamilyStackNavigator } from './FamilyStackNavigator';
import { SettingsStackNavigator } from './SettingsStackNavigator';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { SideRailTabBar, SIDE_RAIL_WIDTH } from './SideRailTabBar';
import { colors } from '../theme/colors';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  const bp = useBreakpoint();
  const isWide = bp !== 'mobile';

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
        options={{ tabBarLabel: 'Calendar', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📅</Text> }} />
      <Tab.Screen name="ShoppingTab" component={ShoppingStackNavigator}
        options={{ tabBarLabel: 'Shopping', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🛒</Text> }} />
      <Tab.Screen name="SpendingTab" component={SpendingStackNavigator}
        options={{ tabBarLabel: 'Spending', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>💸</Text> }} />
      <Tab.Screen name="FamilyTab" component={FamilyStackNavigator}
        options={{ tabBarLabel: 'Family', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>👨‍👩‍👧</Text> }} />
      <Tab.Screen name="SettingsTab" component={SettingsStackNavigator}
        options={{ tabBarLabel: 'Settings', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>⚙️</Text> }} />
    </Tab.Navigator>
  );
}
