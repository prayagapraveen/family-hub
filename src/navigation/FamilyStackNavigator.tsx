import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { FamilyStackParamList } from './types';
import FamilyListScreen from '../screens/Family/FamilyListScreen';
import AddFamilyMemberScreen from '../screens/Family/AddFamilyMemberScreen';
import InvitationShareScreen from '../screens/Family/InvitationShareScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<FamilyStackParamList>();

export function FamilyStackNavigator() {
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="FamilyList" component={FamilyListScreen} options={{ title: 'Family' }} />
      <Stack.Screen name="AddFamilyMember" component={AddFamilyMemberScreen} options={{ title: 'Add Member' }} />
      <Stack.Screen name="EditFamilyMember" component={AddFamilyMemberScreen} options={{ title: 'Edit Member' }} />
      <Stack.Screen name="InvitationShare" component={InvitationShareScreen} options={{ title: 'Invite' }} />
    </Stack.Navigator>
  );
}
