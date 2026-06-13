import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { ChoresStackParamList } from './types';
import ChoreBoardScreen from '../screens/Chores/ChoreBoardScreen';
import AddEditChoreScreen from '../screens/Chores/AddEditChoreScreen';
import LeaderboardScreen from '../screens/Chores/LeaderboardScreen';
import RewardsScreen from '../screens/Chores/RewardsScreen';
import FairnessScreen from '../screens/Chores/FairnessScreen';
import MemberProgressScreen from '../screens/Chores/MemberProgressScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<ChoresStackParamList>();

export function ChoresStackNavigator() {
  const { t } = useTranslation();
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="ChoresMain" component={ChoreBoardScreen} options={{ title: t('chores.title') }} />
      <Stack.Screen name="AddEditChore" component={AddEditChoreScreen} options={{ title: t('chores.addChore') }} />
      <Stack.Screen name="Leaderboard" component={LeaderboardScreen} options={{ title: t('chores.leaderboard') }} />
      <Stack.Screen name="Rewards" component={RewardsScreen} options={{ title: t('chores.rewards') }} />
      <Stack.Screen name="Fairness" component={FairnessScreen} options={{ title: t('chores.fairness') }} />
      <Stack.Screen name="MemberProgress" component={MemberProgressScreen} options={{ title: t('chores.progress') }} />
    </Stack.Navigator>
  );
}
