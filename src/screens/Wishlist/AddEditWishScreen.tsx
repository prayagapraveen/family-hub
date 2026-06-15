import React, { useMemo } from 'react';
import { StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { WishlistStackParamList } from '../../navigation/types';
import { useAppSelector } from '../../store/hooks';
import { selectWishes } from '../../store/slices/wishSlice';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import WishForm from './WishForm';
import { colors } from '../../theme/colors';

type Rt = RouteProp<WishlistStackParamList, 'AddEditWish'>;

export default function AddEditWishScreen() {
  const navigation = useNavigation();
  const route = useRoute<Rt>();
  const wishId = route.params?.wishId;
  const wishes = useAppSelector(selectWishes);
  const existing = useMemo(() => wishes.find((w) => w.id === wishId), [wishes, wishId]);

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ResponsiveContainer>
        <WishForm existing={existing} onSaved={() => navigation.goBack()} onDeleted={() => navigation.goBack()} />
      </ResponsiveContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});
