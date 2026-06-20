import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { SpendingStackParamList } from './types';
import BillsScreen from '../screens/Spending/BillsScreen';
import BillDetailScreen from '../screens/Spending/BillDetailScreen';
import InsightsScreen from '../screens/Spending/InsightsScreen';
import PriceComparisonScreen from '../screens/Spending/PriceComparisonScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<SpendingStackParamList>();

export function SpendingStackNavigator() {
  const { t } = useTranslation();
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="SpendingMain" component={BillsScreen} options={{ title: t('spending.title') }} />
      <Stack.Screen name="BillDetail" component={BillDetailScreen} options={{ title: 'Bill' }} />
      <Stack.Screen name="Insights" component={InsightsScreen} options={{ title: t('spending.insights') }} />
      <Stack.Screen
        name="PriceComparison"
        component={PriceComparisonScreen}
        options={{ title: t('priceComparison.title') }}
      />
    </Stack.Navigator>
  );
}
