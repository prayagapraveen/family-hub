import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import type { MainTabParamList } from './types';
import { CalendarStackNavigator } from './CalendarStackNavigator';
import { FamilyStackNavigator } from './FamilyStackNavigator';
import { SettingsStackNavigator } from './SettingsStackNavigator';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { SideRailTabBar, SIDE_RAIL_WIDTH } from './SideRailTabBar';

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
        tabBarActiveTintColor: '#1976D2',
        tabBarInactiveTintColor: '#757575',
        tabBarStyle: isWide
          ? { display: 'none' }
          : { backgroundColor: '#FFFFFF', borderTopColor: '#E0E0E0', height: 60, paddingBottom: 8, paddingTop: 8 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tab.Screen name="CalendarTab" component={CalendarStackNavigator}
        options={{ tabBarLabel: 'Calendar', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📅</Text> }} />
      <Tab.Screen name="FamilyTab" component={FamilyStackNavigator}
        options={{ tabBarLabel: 'Family', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>👨‍👩‍👧</Text> }} />
      <Tab.Screen name="SettingsTab" component={SettingsStackNavigator}
        options={{ tabBarLabel: 'Settings', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>⚙️</Text> }} />
    </Tab.Navigator>
  );
}
