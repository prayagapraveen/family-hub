import { Platform } from 'react-native';
import { colors } from '../theme/colors';
import { fontFamily } from '../theme/typography';

export const defaultStackHeaderOptions = {
  headerStyle: {
    backgroundColor: colors.surface,
    ...(Platform.OS === 'web'
      ? { borderBottomWidth: 1, borderBottomColor: colors.border }
      : {}),
  },
  headerTintColor: colors.text,
  headerTitleStyle: {
    fontFamily,
    fontWeight: '600' as const,
    fontSize: 17,
    color: colors.text,
  },
  headerShadowVisible: false,
  headerBackTitleVisible: false,
  contentStyle: { backgroundColor: colors.background },
};
