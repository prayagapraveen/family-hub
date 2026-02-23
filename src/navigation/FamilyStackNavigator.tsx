import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { FamilyStackParamList } from './types';
import FamilyListScreen from '../screens/Family/FamilyListScreen';
import AddFamilyMemberScreen from '../screens/Family/AddFamilyMemberScreen';

const Stack = createNativeStackNavigator<FamilyStackParamList>();

export function FamilyStackNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="FamilyList" component={FamilyListScreen} options={{ title: 'Family Members' }} />
      <Stack.Screen name="AddFamilyMember" component={AddFamilyMemberScreen} options={{ title: 'Add Member' }} />
      <Stack.Screen name="EditFamilyMember" component={AddFamilyMemberScreen} options={{ title: 'Edit Member' }} />
    </Stack.Navigator>
  );
}
