import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { CalendarStackParamList } from './types';
import CalendarScreen from '../screens/Calendar/CalendarScreen';
import EventDetailScreen from '../screens/Event/EventDetailScreen';
import CreateEditEventScreen from '../screens/Event/CreateEditEventScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<CalendarStackParamList>();

export function CalendarStackNavigator() {
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="CalendarMain" component={CalendarScreen} options={{ title: 'Calendar' }} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen} options={{ title: 'Event Details' }} />
      <Stack.Screen name="CreateEvent" component={CreateEditEventScreen} options={{ title: 'New Event' }} />
      <Stack.Screen name="EditEvent" component={CreateEditEventScreen} options={{ title: 'Edit Event' }} />
    </Stack.Navigator>
  );
}
