import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';
import VersionCheck from 'react-native-version-check';
import { checkForAppUpdate, dismissUpdate } from '@/utils/versionChecker';

const versionCheck = VersionCheck as unknown as {
  getLatestVersion: jest.Mock;
  getStoreUrl: jest.Mock;
  needUpdate: jest.Mock;
};

const deviceInfo = DeviceInfo as unknown as {
  getVersion: jest.Mock;
  getBundleId: jest.Mock;
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  deviceInfo.getVersion.mockReturnValue('1.10.1');
  deviceInfo.getBundleId.mockReturnValue('com.lumi.mobile');
  versionCheck.getLatestVersion.mockResolvedValue('1.11.0');
  versionCheck.getStoreUrl.mockResolvedValue(
    'https://play.google.com/store/apps/details?id=com.lumi.mobile'
  );
  versionCheck.needUpdate.mockResolvedValue({ isNeeded: true });
});

describe('checkForAppUpdate', () => {
  it('reports an available update with the store URL', async () => {
    const result = await checkForAppUpdate();

    expect(result).toEqual({
      currentVersion: '1.10.1',
      latestVersion: '1.11.0',
      updateAvailable: true,
      storeUrl: 'https://play.google.com/store/apps/details?id=com.lumi.mobile',
    });
  });

  it('reports no update when the store version is not newer', async () => {
    versionCheck.needUpdate.mockResolvedValue({ isNeeded: false });

    const result = await checkForAppUpdate();

    expect(result).toEqual(
      expect.objectContaining({ updateAvailable: false, currentVersion: '1.10.1' })
    );
  });

  it('does not prompt for a version the user dismissed', async () => {
    await AsyncStorage.setItem('update_dismissed_version', '1.11.0');

    const result = await checkForAppUpdate();

    expect(result).toEqual(
      expect.objectContaining({ updateAvailable: false, latestVersion: '1.11.0' })
    );
  });

  it('checks at most once per 24 hours', async () => {
    await checkForAppUpdate();
    versionCheck.getLatestVersion.mockClear();

    const second = await checkForAppUpdate();

    expect(second).toBeNull();
    expect(versionCheck.getLatestVersion).not.toHaveBeenCalled();
  });

  it('checks again after the 24 hour window', async () => {
    await checkForAppUpdate();

    const stored = await AsyncStorage.getItem('last_update_check');
    await AsyncStorage.setItem('last_update_check', String(Number(stored) - 25 * 60 * 60 * 1000));

    const second = await checkForAppUpdate();

    expect(second).not.toBeNull();
    expect(versionCheck.getLatestVersion).toHaveBeenCalledTimes(2);
  });

  it('strips the .dev suffix from development builds', async () => {
    deviceInfo.getBundleId.mockReturnValue('com.lumi.mobile.dev');

    await checkForAppUpdate();

    expect(versionCheck.getLatestVersion).toHaveBeenCalledWith({
      packageName: 'com.lumi.mobile',
      bundleId: 'com.lumi.mobile',
    });
  });

  it('fails silently when the store lookup throws', async () => {
    versionCheck.getLatestVersion.mockRejectedValue(new Error('offline'));

    await expect(checkForAppUpdate()).resolves.toBeNull();
  });

  it('fails silently when the version comparison throws', async () => {
    versionCheck.needUpdate.mockRejectedValue(new Error('boom'));

    await expect(checkForAppUpdate()).resolves.toBeNull();
  });
});

describe('dismissUpdate', () => {
  it('remembers the dismissed version', async () => {
    await dismissUpdate('1.11.0');

    expect(await AsyncStorage.getItem('update_dismissed_version')).toBe('1.11.0');
  });

  it('does not throw when storage fails', async () => {
    const spy = jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'));

    await expect(dismissUpdate('1.11.0')).resolves.toBeUndefined();
    spy.mockRestore();
  });
});
