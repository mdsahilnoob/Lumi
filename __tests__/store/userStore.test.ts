import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserStore } from '@/app/store/userStore';

beforeEach(async () => {
  await AsyncStorage.clear();
  useUserStore.setState({
    username: '',
    hasCompletedOnboarding: false,
    isLoading: true,
    reflectionRemindersEnabled: true,
  });
});

describe('initializeUser', () => {
  it('falls back to first-run defaults when storage is empty', async () => {
    await useUserStore.getState().initializeUser();

    expect(useUserStore.getState()).toEqual(
      expect.objectContaining({
        username: '',
        hasCompletedOnboarding: false,
        isLoading: false,
        reflectionRemindersEnabled: true,
      })
    );
  });

  it('restores the username, onboarding flag and reminder preference', async () => {
    await AsyncStorage.setItem('username', 'Ada');
    await AsyncStorage.setItem('hasCompletedOnboarding', 'true');
    await AsyncStorage.setItem('reflectionRemindersEnabled', 'false');

    await useUserStore.getState().initializeUser();

    expect(useUserStore.getState()).toEqual(
      expect.objectContaining({
        username: 'Ada',
        hasCompletedOnboarding: true,
        isLoading: false,
        reflectionRemindersEnabled: false,
      })
    );
  });

  it('stops the loading state even if storage throws', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('storage unavailable'));

    await useUserStore.getState().initializeUser();

    expect(useUserStore.getState().isLoading).toBe(false);
  });
});

describe('setOnboardingComplete', () => {
  it('persists both the flag and the username', async () => {
    await useUserStore.getState().setOnboardingComplete('Ada');

    expect(await AsyncStorage.getItem('hasCompletedOnboarding')).toBe('true');
    expect(await AsyncStorage.getItem('username')).toBe('Ada');
    expect(useUserStore.getState()).toEqual(
      expect.objectContaining({
        username: 'Ada',
        hasCompletedOnboarding: true,
      })
    );
  });
});

describe('updateUsername', () => {
  it('persists the new name', async () => {
    await useUserStore.getState().updateUsername('Grace');

    expect(await AsyncStorage.getItem('username')).toBe('Grace');
    expect(useUserStore.getState().username).toBe('Grace');
  });

  it('propagates storage errors to the caller', async () => {
    (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('disk full'));

    await expect(useUserStore.getState().updateUsername('Grace')).rejects.toThrow('disk full');
  });
});

describe('setReflectionRemindersEnabled', () => {
  it('stores the preference as a string', async () => {
    await useUserStore.getState().setReflectionRemindersEnabled(false);

    expect(await AsyncStorage.getItem('reflectionRemindersEnabled')).toBe('false');
    expect(useUserStore.getState().reflectionRemindersEnabled).toBe(false);
  });

  it('can re-enable reminders', async () => {
    await useUserStore.getState().setReflectionRemindersEnabled(true);

    expect(await AsyncStorage.getItem('reflectionRemindersEnabled')).toBe('true');
    expect(useUserStore.getState().reflectionRemindersEnabled).toBe(true);
  });
});
