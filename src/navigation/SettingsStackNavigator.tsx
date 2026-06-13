import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { SettingsStackParamList } from './types';
import SettingsScreen from '../screens/Settings/SettingsScreen';
import NotificationPrefsScreen from '../screens/Settings/NotificationPrefsScreen';
import ThemeScreen from '../screens/Settings/ThemeScreen';
import LabelsScreen from '../screens/Settings/LabelsScreen';
import TitlePresetsScreen from '../screens/Settings/TitlePresetsScreen';
import LanguageScreen from '../screens/Settings/LanguageScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export function SettingsStackNavigator() {
  const { t } = useTranslation();
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="SettingsMain" component={SettingsScreen} options={{ title: t('settings.title') }} />
      <Stack.Screen name="NotificationPrefs" component={NotificationPrefsScreen} options={{ title: t('settings.notifications') }} />
      <Stack.Screen name="ThemeSettings" component={ThemeScreen} options={{ title: t('settings.theme') }} />
      <Stack.Screen name="Labels" component={LabelsScreen} options={{ title: t('settings.labels') }} />
      <Stack.Screen name="TitlePresets" component={TitlePresetsScreen} options={{ title: t('settings.titlePresets') }} />
      <Stack.Screen name="Language" component={LanguageScreen} options={{ title: t('settings.language') }} />
    </Stack.Navigator>
  );
}
