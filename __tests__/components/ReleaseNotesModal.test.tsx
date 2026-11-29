import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UpdateModal } from '@/app/components/ReleaseNotesModal';
import type { UpdateInfo } from '@/utils/versionChecker';

const updateInfo: UpdateInfo = {
  currentVersion: '1.10.1',
  latestVersion: '1.11.0',
  updateAvailable: true,
  storeUrl: 'https://play.google.com/store/apps/details?id=com.lumi.mobile',
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

describe('UpdateModal', () => {
  it('renders nothing when there is no update', async () => {
    const { toJSON } = await render(
      <UpdateModal visible updateInfo={null} onClose={jest.fn()} onDismiss={jest.fn()} />
    );

    expect(toJSON()).toBeNull();
  });

  it('renders the available version and both actions', async () => {
    const { getByText } = await render(
      <UpdateModal visible updateInfo={updateInfo} onClose={jest.fn()} onDismiss={jest.fn()} />
    );

    expect(getByText('Update Available!')).toBeTruthy();
    expect(getByText(/1.10.1/)).toBeTruthy();
    expect(getByText(/1.11.0/)).toBeTruthy();
    expect(getByText('Update Now')).toBeTruthy();
    expect(getByText('Maybe Later')).toBeTruthy();
  });

  it('opens the store and closes on Update Now', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const onClose = jest.fn();
    const { getByText } = await render(
      <UpdateModal visible updateInfo={updateInfo} onClose={onClose} onDismiss={jest.fn()} />
    );

    await fireEvent.press(getByText('Update Now'));

    expect(openURL).toHaveBeenCalledWith(updateInfo.storeUrl);
    expect(onClose).toHaveBeenCalled();
  });

  it('dismisses and remembers the skipped version', async () => {
    const onDismiss = jest.fn();
    const { getByText } = await render(
      <UpdateModal visible updateInfo={updateInfo} onClose={jest.fn()} onDismiss={onDismiss} />
    );

    await fireEvent.press(getByText('Maybe Later'));

    await waitFor(() => expect(onDismiss).toHaveBeenCalled());
    expect(await AsyncStorage.getItem('update_dismissed_version')).toBe('1.11.0');
  });
});
