import { Platform } from 'react-native';
import {
  EventFrequency,
  checkForPermission,
  queryUsageStats,
  showUsageAccessSettings,
} from '@brighthustle/react-native-usage-stats-manager';
import {
  checkUsagePermission,
  getAppUsageStats,
  getLastDayUsageStats,
  getLastWeekUsageStats,
} from '@/utils/usageStats';

const native = {
  checkForPermission: checkForPermission as jest.Mock,
  queryUsageStats: queryUsageStats as jest.Mock,
  showUsageAccessSettings: showUsageAccessSettings as jest.Mock,
};

const originalOS = Platform.OS;

const setOS = (os: 'android' | 'ios') => {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
};

beforeEach(() => {
  jest.clearAllMocks();
  native.checkForPermission.mockResolvedValue(true);
  native.queryUsageStats.mockResolvedValue([{ appName: 'Chrome' }]);
});

afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  jest.useRealTimers();
});

describe('non-Android platforms', () => {
  it('never reports usage permission', async () => {
    setOS('ios');

    await expect(checkUsagePermission(true)).resolves.toBe(false);
    expect(native.checkForPermission).not.toHaveBeenCalled();
    expect(native.showUsageAccessSettings).not.toHaveBeenCalled();
  });

  it('returns no usage data', async () => {
    setOS('ios');

    await expect(getAppUsageStats(0, 1)).resolves.toEqual([]);
    expect(native.queryUsageStats).not.toHaveBeenCalled();
  });
});

describe('checkUsagePermission (Android)', () => {
  beforeEach(() => setOS('android'));

  it('returns true when the OS grants access', async () => {
    await expect(checkUsagePermission()).resolves.toBe(true);
    expect(native.checkForPermission).toHaveBeenCalledTimes(1);
  });

  it('does not open settings unless autoPrompt is set', async () => {
    native.checkForPermission.mockResolvedValue(false);

    await expect(checkUsagePermission(false)).resolves.toBe(false);
    expect(native.showUsageAccessSettings).not.toHaveBeenCalled();
  });

  it('opens the usage-access screen when autoPrompt is set', async () => {
    native.checkForPermission.mockResolvedValue(false);

    await expect(checkUsagePermission(true)).resolves.toBe(false);
    expect(native.showUsageAccessSettings).toHaveBeenCalledWith('');
  });
});

describe('getAppUsageStats (Android)', () => {
  beforeEach(() => setOS('android'));

  it('queries daily stats for the requested window', async () => {
    const stats = await getAppUsageStats(1000, 2000);

    expect(stats).toEqual([{ appName: 'Chrome' }]);
    expect(native.queryUsageStats).toHaveBeenCalledWith(
      EventFrequency.INTERVAL_DAILY,
      1000,
      2000
    );
  });

  it('returns an empty array when the native query fails', async () => {
    native.queryUsageStats.mockRejectedValue(new Error('native failure'));

    await expect(getAppUsageStats(0, 1)).resolves.toEqual([]);
  });

  it('uses a 24 hour window for the last day', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-03-04T10:00:00+05:30'));

    await getLastDayUsageStats();

    const [, start, end] = native.queryUsageStats.mock.calls[0];
    expect(end - start).toBe(24 * 60 * 60 * 1000);
  });

  it('uses a 7 day window for the last week', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-03-04T10:00:00+05:30'));

    await getLastWeekUsageStats();

    const [, start, end] = native.queryUsageStats.mock.calls[0];
    expect(end - start).toBe(7 * 24 * 60 * 60 * 1000);
  });
});
