import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View } from 'react-native';
import type { RootStackParamList } from './types';
import { AuthStackNavigator } from './AuthStackNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import { OnboardingStackNavigator } from './OnboardingStackNavigator';
import { useAppSelector } from '../store/hooks';
import LoadingIndicator from '../components/LoadingIndicator';
import { colors } from '../theme/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

function LoadingSplash() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <LoadingIndicator />
    </View>
  );
}

export function RootNavigator() {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const onboardingStatus = useAppSelector((state) => state.auth.onboardingStatus);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <Stack.Screen name="Auth" component={AuthStackNavigator} />
      ) : onboardingStatus === 'in-family' ? (
        <Stack.Screen name="Main" component={MainTabNavigator} />
      ) : onboardingStatus === 'needs-onboarding' ? (
        <Stack.Screen name="Onboarding" component={OnboardingStackNavigator} />
      ) : (
        // 'unknown' — auth user resolved, userDoc still loading. Brief splash
        // avoids flashing the onboarding screen at returning users.
        <Stack.Screen name="Loading" component={LoadingSplash} />
      )}
    </Stack.Navigator>
  );
}
