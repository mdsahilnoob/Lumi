import { act, renderHook } from '@testing-library/react-native';
import { useTheme } from '@/hooks/useTheme';
import { useThemeStore, lightTheme, darkTheme } from '@/app/store/themeStore';

beforeEach(() => {
  useThemeStore.setState({ mode: 'light', colors: lightTheme, isDark: false });
});

describe('useTheme', () => {
  it('exposes the active palette', async () => {
    const { result } = await renderHook(() => useTheme());

    expect(result.current.mode).toBe('light');
    expect(result.current.isDark).toBe(false);
    expect(result.current.colors).toEqual(lightTheme);
  });

  it('re-renders with the dark palette after setTheme', async () => {
    const { result } = await renderHook(() => useTheme());

    await act(async () => {
      result.current.setTheme('dark');
    });

    expect(result.current.isDark).toBe(true);
    expect(result.current.colors).toEqual(darkTheme);
  });

  it('creates styles from the current palette', async () => {
    const { result } = await renderHook(() => useTheme());
    const styles = result.current.createThemedStyles(colors => ({
      box: { backgroundColor: colors.background, flexDirection: 'row' as const },
    }));

    expect(styles.box).toEqual(
      expect.objectContaining({ backgroundColor: lightTheme.background, flexDirection: 'row' })
    );
  });
});
