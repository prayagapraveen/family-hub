import React, { useEffect, useRef } from 'react';
import { createNativeStackNavigator, NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import type { OnboardingStackParamList } from './types';
import OnboardingScreen from '../screens/Onboarding/OnboardingScreen';
import JoinFamilyScreen from '../screens/Onboarding/JoinFamilyScreen';
import { defaultStackHeaderOptions } from './screenOptions';
import { useAppSelector } from '../store/hooks';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

function OnboardingHomeWithRedirect() {
  const navigation = useNavigation<NativeStackNavigationProp<OnboardingStackParamList, 'OnboardingHome'>>();
  const pendingJoinCode = useAppSelector((state) => state.auth.pendingJoinCode);
  const redirected = useRef(false);

  useEffect(() => {
    if (pendingJoinCode && !redirected.current) {
      redirected.current = true;
      navigation.navigate('JoinFamily', { code: pendingJoinCode });
    }
  }, [pendingJoinCode, navigation]);

  return <OnboardingScreen />;
}

export function OnboardingStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ ...defaultStackHeaderOptions, headerShown: false }}>
      <Stack.Screen name="OnboardingHome" component={OnboardingHomeWithRedirect} />
      <Stack.Screen
        name="JoinFamily"
        component={JoinFamilyScreen}
        options={{ headerShown: true, title: 'Join family' }}
      />
    </Stack.Navigator>
  );
}
