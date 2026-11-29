import { render } from '@testing-library/react-native';
import HeartAnimation from '@/app/components/HeartAnimation';

describe('HeartAnimation', () => {
  it('renders the animated heart', async () => {
    const { toJSON } = await render(<HeartAnimation />);

    expect(toJSON()).toBeTruthy();
  });
});
