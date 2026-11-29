import { render } from '@testing-library/react-native';
import { SplashScreen } from '@/app/components/SplashScreen';

describe('SplashScreen', () => {
  it('renders', async () => {
    const { toJSON } = await render(<SplashScreen />);

    expect(toJSON()).toBeTruthy();
  });
});
