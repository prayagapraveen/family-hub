import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { ShoppingStackParamList } from './types';
import ShoppingScreen from '../screens/Shopping/ShoppingScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<ShoppingStackParamList>();

export function ShoppingStackNavigator() {
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="ShoppingMain" component={ShoppingScreen} options={{ title: 'Shopping' }} />
    </Stack.Navigator>
  );
}
