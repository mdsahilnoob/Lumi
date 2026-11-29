import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OnboardingScreens } from '@/app/components/OnboardingScreens';

const wrap = (element: React.ReactElement) => (
  <SafeAreaProvider
    initialMetrics={{
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: 47, left: 0, right: 0, bottom: 34 },
    }}>
    {element}
  </SafeAreaProvider>
);

import { useUserStore } from '@/app/store/userStore';

beforeEach(async () => {
  await AsyncStorage.clear();
  useUserStore.setState({
    username: '',
    hasCompletedOnboarding: false,
    isLoading: false,
    reflectionRemindersEnabled: true,
  });
});

describe('OnboardingScreens', () => {
  it('opens on the username step', async () => {
    const { getByText, getByPlaceholderText } = await render(
      wrap(<OnboardingScreens onComplete={jest.fn()} />)
    );

    expect(getByText('Welcome to Lumi')).toBeTruthy();
    expect(getByPlaceholderText('Enter your name')).toBeTruthy();
    expect(getByText('Continue')).toBeTruthy();
  });

  it('keeps the user on step one when the name is empty', async () => {
    const onComplete = jest.fn();
    const { getByText, queryByText } = await render(wrap(<OnboardingScreens onComplete={onComplete} />));

    await fireEvent.press(getByText('Continue'));

    expect(getByText('Welcome to Lumi')).toBeTruthy();
    expect(queryByText('Skip')).toBeNull();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('moves to the tour after entering a name', async () => {
    const { getByText, getByPlaceholderText } = await render(
      wrap(<OnboardingScreens onComplete={jest.fn()} />)
    );

    await fireEvent.changeText(getByPlaceholderText('Enter your name'), 'Ada');
    await fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByText('Skip')).toBeTruthy());
  });

  it('completes onboarding when the tour is skipped', async () => {
    const onComplete = jest.fn();
    const { getByText, getByPlaceholderText } = await render(
      wrap(<OnboardingScreens onComplete={onComplete} />)
    );

    await fireEvent.changeText(getByPlaceholderText('Enter your name'), 'Ada');
    await fireEvent.press(getByText('Continue'));
    await waitFor(() => expect(getByText('Skip')).toBeTruthy());
    await fireEvent.press(getByText('Skip'));

    await waitFor(() => expect(onComplete).toHaveBeenCalledWith('Ada'));
    expect(await AsyncStorage.getItem('hasCompletedOnboarding')).toBe('true');
    expect(await AsyncStorage.getItem('username')).toBe('Ada');
    expect(useUserStore.getState().hasCompletedOnboarding).toBe(true);
  });
});
