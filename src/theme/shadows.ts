import { Platform, ViewStyle } from 'react-native';

const webShadow = (boxShadow: string): ViewStyle =>
  Platform.OS === 'web' ? ({ boxShadow } as unknown as ViewStyle) : {};

export const shadows = {
  none: {} as ViewStyle,
  xs: {
    ...webShadow('0 1px 2px rgba(15, 23, 42, 0.04)'),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  } as ViewStyle,
  sm: {
    ...webShadow('0 2px 4px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)'),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  } as ViewStyle,
  md: {
    ...webShadow('0 6px 16px rgba(15, 23, 42, 0.08), 0 2px 4px rgba(15, 23, 42, 0.04)'),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  } as ViewStyle,
  lg: {
    ...webShadow('0 16px 32px rgba(15, 23, 42, 0.10), 0 4px 8px rgba(15, 23, 42, 0.04)'),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.10,
    shadowRadius: 24,
    elevation: 8,
  } as ViewStyle,
  focusRing: {
    ...webShadow('0 0 0 4px rgba(79, 70, 229, 0.18)'),
  } as ViewStyle,
};
