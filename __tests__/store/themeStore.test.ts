import { useThemeStore, lightTheme, darkTheme } from '@/app/store/themeStore';
import { Appearance } from 'react-native';

beforeEach(() => {
  useThemeStore.setState({ mode: 'light', colors: lightTheme, isDark: false });
  jest.restoreAllMocks();
});

describe('useThemeStore.setTheme', () => {
  it('applies the light palette', () => {
    useThemeStore.getState().setTheme('light');

    expect(useThemeStore.getState()).toEqual(
      expect.objectContaining({ mode: 'light', isDark: false, colors: lightTheme })
    );
  });

  it('applies the dark palette', () => {
    useThemeStore.getState().setTheme('dark');

    expect(useThemeStore.getState()).toEqual(
      expect.objectContaining({ mode: 'dark', isDark: true, colors: darkTheme })
    );
  });

  it('follows the OS when mode is "system"', () => {
    jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('dark');

    useThemeStore.getState().setTheme('system');

    expect(useThemeStore.getState()).toEqual(
      expect.objectContaining({ mode: 'system', isDark: true, colors: darkTheme })
    );
  });
});

describe('useThemeStore.initializeTheme', () => {
  it('re-applies the saved mode and returns a removable listener', () => {
    useThemeStore.setState({ mode: 'dark', colors: lightTheme, isDark: false });
    const remove = jest.fn();
    jest.spyOn(Appearance, 'addChangeListener').mockReturnValue({ remove } as any);

    const subscription = useThemeStore.getState().initializeTheme();

    expect(useThemeStore.getState().isDark).toBe(true);
    expect(subscription).toEqual({ remove });
  });

  it('reacts to OS changes only in "system" mode', () => {
    let listener: ((prefs: { colorScheme: string | null }) => void) | undefined;
    jest.spyOn(Appearance, 'addChangeListener').mockImplementation(cb => {
      listener = cb as any;
      return { remove: jest.fn() } as any;
    });

    useThemeStore.setState({ mode: 'system', colors: lightTheme, isDark: false });
    useThemeStore.getState().initializeTheme();
    expect(listener).toBeDefined();

    listener!({ colorScheme: 'dark' });
    expect(useThemeStore.getState().isDark).toBe(true);

    useThemeStore.setState({ mode: 'light', colors: lightTheme, isDark: false });
    listener!({ colorScheme: 'dark' });
    expect(useThemeStore.getState().isDark).toBe(false);
  });
});
