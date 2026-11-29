import { fireEvent, render } from '@testing-library/react-native';
import { UsageChart } from '@/app/components/UsageChart';

const usage = [
  { appName: 'Instagram', totalTimeInForeground: 600 },
  { appName: 'Chrome', totalTimeInForeground: 300 },
];

describe('UsageChart', () => {
  it('asks for usage access when permission is missing', async () => {
    const onRequestPermission = jest.fn();
    const { getByText } = await render(
      <UsageChart usageData={[]} hasPermission={false} onRequestPermission={onRequestPermission} />
    );

    expect(getByText('App Usage Insights')).toBeTruthy();
    expect(getByText('Allow Access')).toBeTruthy();

    await fireEvent.press(getByText('Allow Access'));
    expect(onRequestPermission).toHaveBeenCalledTimes(1);
  });

  it('renders the top apps and total screen time', async () => {
    const { getByText } = await render(<UsageChart usageData={usage} hasPermission />);

    expect(getByText('Instagram')).toBeTruthy();
    expect(getByText('Chrome')).toBeTruthy();
    expect(getByText(/Total screen time:/)).toBeTruthy();
  });

  it('renders nothing when permission is denied without a callback', async () => {
    const { toJSON } = await render(<UsageChart usageData={usage} hasPermission={false} />);

    expect(toJSON()).toBeNull();
  });
});
