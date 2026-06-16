import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { HealthStackParamList } from './types';
import HealthDashboardScreen from '../screens/Health/HealthDashboardScreen';
import LogHealthEntryScreen from '../screens/Health/LogHealthEntryScreen';
import HealthProfileScreen from '../screens/Health/HealthProfileScreen';
import FamilyHealthScreen from '../screens/Health/FamilyHealthScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<HealthStackParamList>();

export function HealthStackNavigator() {
  const { t } = useTranslation();
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="HealthMain" component={HealthDashboardScreen} options={{ title: t('health.title') }} />
      <Stack.Screen name="LogHealthEntry" component={LogHealthEntryScreen} options={{ title: t('health.logEntry') }} />
      <Stack.Screen name="HealthProfile" component={HealthProfileScreen} options={{ title: t('health.profileSharing') }} />
      <Stack.Screen name="FamilyHealth" component={FamilyHealthScreen} options={{ title: t('health.familyTitle') }} />
    </Stack.Navigator>
  );
}
