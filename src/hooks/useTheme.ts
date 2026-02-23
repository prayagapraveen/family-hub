import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useAppSelector } from '../store/hooks';
import { colors } from '../theme/colors';

export function useTheme() {
  const systemScheme = useColorScheme();
  const themePrefs = useAppSelector((state) => state.settings.theme);

  const isDark = useMemo(() => {
    if (themePrefs.mode === 'system') return systemScheme === 'dark';
    return themePrefs.mode === 'dark';
  }, [themePrefs.mode, systemScheme]);

  const themeColors = useMemo(() => {
    if (!isDark) return colors;
    return {
      ...colors,
      background: colors.dark.background,
      surface: colors.dark.surface,
      surfaceVariant: colors.dark.surfaceVariant,
      text: colors.dark.text,
      textSecondary: colors.dark.textSecondary,
      border: colors.dark.border,
      divider: colors.dark.divider,
    };
  }, [isDark]);

  return { colors: themeColors, isDark, accentColor: themePrefs.accentColor };
}
