import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { SettingsStackParamList } from './types';
import SettingsScreen from '../screens/Settings/SettingsScreen';
import NotificationPrefsScreen from '../screens/Settings/NotificationPrefsScreen';
import ThemeScreen from '../screens/Settings/ThemeScreen';
import LabelsScreen from '../screens/Settings/LabelsScreen';
import TitlePresetsScreen from '../screens/Settings/TitlePresetsScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export function SettingsStackNavigator() {
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="SettingsMain" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen name="NotificationPrefs" component={NotificationPrefsScreen} options={{ title: 'Notifications' }} />
      <Stack.Screen name="ThemeSettings" component={ThemeScreen} options={{ title: 'Theme' }} />
      <Stack.Screen name="Labels" component={LabelsScreen} options={{ title: 'Labels' }} />
      <Stack.Screen name="TitlePresets" component={TitlePresetsScreen} options={{ title: 'Title presets' }} />
    </Stack.Navigator>
  );
}
