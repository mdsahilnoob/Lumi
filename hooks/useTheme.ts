import { useThemeStore, ThemeColors } from '@/app/store/themeStore';
import { StyleSheet, ViewStyle, TextStyle, ImageStyle } from 'react-native';

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

export const useTheme = () => {
  const { colors, isDark, mode, setTheme } = useThemeStore();

  // Helper function to create themed styles. The explicit NamedStyles
  // constraint keeps literal unions (`'row'`, `'center'`, …) intact instead of
  // widening them to `string`.
  const createThemedStyles = <T extends NamedStyles>(
    styleCreator: (colors: ThemeColors) => T
  ): T => {
    return StyleSheet.create(styleCreator(colors));
  };

  return {
    colors,
    isDark,
    mode,
    setTheme,
    createThemedStyles,
  };
};
