import './src/i18n';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppProviders } from './src/app/providers';
import { RootNavigator } from './src/navigation/RootNavigator';
import { AppInitializer } from './src/app/AppInitializer';

export default function App() {
  return (
    <AppProviders>
      <SafeAreaProvider>
        <AppInitializer />
        <NavigationContainer>
          <RootNavigator />
          <StatusBar style="auto" />
        </NavigationContainer>
      </SafeAreaProvider>
    </AppProviders>
  );
}
