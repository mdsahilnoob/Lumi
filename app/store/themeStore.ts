import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, ColorSchemeName } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeColors {
  // Backgrounds
  background: string;
  surface: string;
  card: string;
  
  // Text
  text: string;
  textSecondary: string;
  textTertiary: string;
  
  // Borders & Dividers
  border: string;
  divider: string;
  
  // Interactive elements
  primary: string;
  primaryText: string;
  
  // Status bar
  statusBarStyle: 'light-content' | 'dark-content';
  statusBarBackground: string;

  // Error
  error: string;
}

export const lightTheme: ThemeColors = {
  background: '#ffffff',
  surface: '#f4f4f5',
  card: '#ffffff',
  text: '#09090b',
  textSecondary: '#71717a',
  textTertiary: '#a1a1aa',
  border: '#e4e4e7',
  divider: '#f4f4f5',
  primary: '#18181b',
  primaryText: '#fafafa',
  statusBarStyle: 'dark-content',
  statusBarBackground: '#ffffff',
  error: '#ef4444',
};

export const darkTheme: ThemeColors = {
  background: '#09090b',
  surface: '#18181b',
  card: '#09090b',
  text: '#fafafa',
  textSecondary: '#a1a1aa',
  textTertiary: '#71717a',
  border: '#27272a',
  divider: '#18181b',
  primary: '#fafafa',
  primaryText: '#18181b',
  statusBarStyle: 'light-content',
  statusBarBackground: '#09090b',
  error: '#ef4444',
};

interface ThemeState {
  mode: ThemeMode;
  colors: ThemeColors;
  isDark: boolean;
  setTheme: (mode: ThemeMode) => void;
  initializeTheme: () => { remove: () => void } | undefined;
}

const getSystemTheme = (): 'light' | 'dark' => {
  const colorScheme = Appearance.getColorScheme();
  return colorScheme === 'dark' ? 'dark' : 'light';
};

const getEffectiveTheme = (mode: ThemeMode): 'light' | 'dark' => {
  if (mode === 'system') {
    return getSystemTheme();
  }
  return mode;
};

const getThemeColors = (effectiveTheme: 'light' | 'dark'): ThemeColors => {
  return effectiveTheme === 'dark' ? darkTheme : lightTheme;
};

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      mode: 'light',
      colors: lightTheme,
      isDark: false,
      
      setTheme: (mode: ThemeMode) => {
        const effectiveTheme = getEffectiveTheme(mode);
        const colors = getThemeColors(effectiveTheme);
        const isDark = effectiveTheme === 'dark';
        
        set({ mode, colors, isDark });
      },
      
      initializeTheme: () => {
        const { mode } = get();
        const effectiveTheme = getEffectiveTheme(mode);
        const colors = getThemeColors(effectiveTheme);
        const isDark = effectiveTheme === 'dark';
        
        set({ colors, isDark });
        
        // Listen for system theme changes
        const subscription = Appearance.addChangeListener(({ colorScheme }) => {
          const { mode } = get();
          if (mode === 'system') {
            const newEffectiveTheme = colorScheme === 'dark' ? 'dark' : 'light';
            const newColors = getThemeColors(newEffectiveTheme);
            const newIsDark = newEffectiveTheme === 'dark';
            
            set({ colors: newColors, isDark: newIsDark });
          }
        });
        
        return subscription;
      },
    }),
    {
      name: 'theme-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ mode: state.mode }),
    }
  )
); 