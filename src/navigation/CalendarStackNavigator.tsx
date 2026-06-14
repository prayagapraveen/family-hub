import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { CalendarStackParamList } from './types';
import CalendarScreen from '../screens/Calendar/CalendarScreen';
import EventDetailScreen from '../screens/Event/EventDetailScreen';
import CreateEditEventScreen from '../screens/Event/CreateEditEventScreen';
import PickupsListScreen from '../screens/Pickups/PickupsListScreen';
import AddEditPickupScreen from '../screens/Pickups/AddEditPickupScreen';
import PickupDetailScreen from '../screens/Pickups/PickupDetailScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<CalendarStackParamList>();

export function CalendarStackNavigator() {
  const { t } = useTranslation();
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="CalendarMain" component={CalendarScreen} options={{ title: 'Calendar' }} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen} options={{ title: 'Event Details' }} />
      <Stack.Screen name="CreateEvent" component={CreateEditEventScreen} options={{ title: 'New Event' }} />
      <Stack.Screen name="EditEvent" component={CreateEditEventScreen} options={{ title: 'Edit Event' }} />
      <Stack.Screen name="Pickups" component={PickupsListScreen} options={{ title: t('pickups.title') }} />
      <Stack.Screen name="AddEditPickup" component={AddEditPickupScreen} options={{ title: t('pickups.addPickup') }} />
      <Stack.Screen name="PickupDetail" component={PickupDetailScreen} options={{ title: t('pickups.detailTitle') }} />
    </Stack.Navigator>
  );
}
