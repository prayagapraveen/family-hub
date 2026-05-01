import { StyleSheet, Platform } from 'react-native';

export const fontFamily = Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});

export const typography = StyleSheet.create({
  display: { fontFamily, fontSize: 36, fontWeight: '700', lineHeight: 44, letterSpacing: -0.5 },
  h1: { fontFamily, fontSize: 28, fontWeight: '700', lineHeight: 36, letterSpacing: -0.3 },
  h2: { fontFamily, fontSize: 22, fontWeight: '600', lineHeight: 30, letterSpacing: -0.2 },
  h3: { fontFamily, fontSize: 18, fontWeight: '600', lineHeight: 26 },
  subtitle1: { fontFamily, fontSize: 16, fontWeight: '600', lineHeight: 24 },
  subtitle2: { fontFamily, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  body1: { fontFamily, fontSize: 15, fontWeight: '400', lineHeight: 22 },
  body2: { fontFamily, fontSize: 14, fontWeight: '400', lineHeight: 20 },
  caption: { fontFamily, fontSize: 12, fontWeight: '400', lineHeight: 16 },
  button: { fontFamily, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  label: { fontFamily, fontSize: 13, fontWeight: '500', lineHeight: 18 },
  overline: { fontFamily, fontSize: 11, fontWeight: '600', lineHeight: 14, textTransform: 'uppercase' as const, letterSpacing: 1 },
});
