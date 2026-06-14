import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { PickupsStackParamList } from './types';
import PickupsListScreen from '../screens/Pickups/PickupsListScreen';
import AddEditPickupScreen from '../screens/Pickups/AddEditPickupScreen';
import PickupDetailScreen from '../screens/Pickups/PickupDetailScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<PickupsStackParamList>();

export function PickupsStackNavigator() {
  const { t } = useTranslation();
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="PickupsMain" component={PickupsListScreen} options={{ title: t('pickups.title') }} />
      <Stack.Screen name="AddEditPickup" component={AddEditPickupScreen} options={{ title: t('pickups.addPickup') }} />
      <Stack.Screen name="PickupDetail" component={PickupDetailScreen} options={{ title: t('pickups.detailTitle') }} />
    </Stack.Navigator>
  );
}
