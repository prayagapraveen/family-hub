import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import type { WishlistStackParamList } from './types';
import WishlistScreen from '../screens/Wishlist/WishlistScreen';
import AddEditWishScreen from '../screens/Wishlist/AddEditWishScreen';
import { defaultStackHeaderOptions } from './screenOptions';

const Stack = createNativeStackNavigator<WishlistStackParamList>();

export function WishlistStackNavigator() {
  const { t } = useTranslation();
  return (
    <Stack.Navigator screenOptions={defaultStackHeaderOptions}>
      <Stack.Screen name="WishlistMain" component={WishlistScreen} options={{ title: t('wishlist.title') }} />
      <Stack.Screen name="AddEditWish" component={AddEditWishScreen} options={{ title: t('wishlist.addWish') }} />
    </Stack.Navigator>
  );
}
