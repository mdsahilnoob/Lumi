import { useUsageStore } from '@/app/store/usageStore';
import { clientTools } from '@/utils/tools';
import { checkUsagePermission } from '@/utils/usageStats';

jest.mock('@/utils/tools', () => ({
  clientTools: {
    getUsageStats: jest.fn(),
  },
}));

jest.mock('@/utils/usageStats', () => ({
  checkUsagePermission: jest.fn(),
}));

const tools = clientTools as unknown as { getUsageStats: jest.Mock };
const permission = checkUsagePermission as jest.Mock;

const usage = (appName: string, totalTimeInForeground: number) => ({
  appName,
  totalTimeInForeground,
});

beforeEach(() => {
  jest.clearAllMocks();
  useUsageStore.setState({
    usageData: [],
    hasUsagePermission: null,
    isCheckingPermission: false,
  });
});

describe('checkPermissionStatus', () => {
  it('records a granted permission', async () => {
    permission.mockResolvedValue(true);

    const granted = await useUsageStore.getState().checkPermissionStatus();

    expect(granted).toBe(true);
    expect(useUsageStore.getState().hasUsagePermission).toBe(true);
    expect(useUsageStore.getState().isCheckingPermission).toBe(false);
  });

  it('records a denied permission', async () => {
    permission.mockResolvedValue(false);

    const granted = await useUsageStore.getState().checkPermissionStatus();

    expect(granted).toBe(false);
    expect(useUsageStore.getState().hasUsagePermission).toBe(false);
  });

  it('resets the in-flight flag even when the check throws', async () => {
    permission.mockRejectedValue(new Error('native module missing'));

    const granted = await useUsageStore.getState().checkPermissionStatus();

    expect(granted).toBe(false);
    expect(useUsageStore.getState().hasUsagePermission).toBe(false);
    expect(useUsageStore.getState().isCheckingPermission).toBe(false);
  });
});

describe('refreshUsageData', () => {
  it('keeps the top three apps sorted by foreground time', async () => {
    useUsageStore.setState({ hasUsagePermission: true });
    tools.getUsageStats.mockResolvedValue({
      success: true,
      appUsageStats: [
        usage('A', 100),
        usage('B', 300),
        usage('C', 200),
        usage('D', 50),
      ],
    });

    await useUsageStore.getState().refreshUsageData();

    expect(useUsageStore.getState().usageData.map(u => u.appName)).toEqual(['B', 'C', 'A']);
  });

  it('marks the permission as missing when the query fails', async () => {
    useUsageStore.setState({ hasUsagePermission: true });
    tools.getUsageStats.mockResolvedValue({ success: false, error: 'No usage permission.' });

    await useUsageStore.getState().refreshUsageData();

    expect(useUsageStore.getState().hasUsagePermission).toBe(false);
  });

  it('keeps permission when the failure is unrelated', async () => {
    useUsageStore.setState({ hasUsagePermission: true });
    tools.getUsageStats.mockResolvedValue({ success: false, error: 'DB error' });

    await useUsageStore.getState().refreshUsageData();

    expect(useUsageStore.getState().hasUsagePermission).toBe(true);
  });

  it('does not query the device when permission is already known to be denied', async () => {
    useUsageStore.setState({ hasUsagePermission: false });

    await useUsageStore.getState().refreshUsageData();

    expect(tools.getUsageStats).not.toHaveBeenCalled();
  });
});

describe('requestUsagePermission', () => {
  it('refreshes usage data once permission is granted', async () => {
    permission.mockResolvedValue(true);
    tools.getUsageStats.mockResolvedValue({
      success: true,
      appUsageStats: [usage('Chrome', 120)],
    });

    const granted = await useUsageStore.getState().requestUsagePermission();

    expect(granted).toBe(true);
    expect(tools.getUsageStats).toHaveBeenCalledTimes(1);
    expect(useUsageStore.getState().usageData).toEqual([
      { appName: 'Chrome', totalTimeInForeground: 120 },
    ]);
  });

  it('does not fetch data when permission stays denied', async () => {
    permission.mockResolvedValue(false);

    const granted = await useUsageStore.getState().requestUsagePermission();

    expect(granted).toBe(false);
    expect(tools.getUsageStats).not.toHaveBeenCalled();
  });
});
