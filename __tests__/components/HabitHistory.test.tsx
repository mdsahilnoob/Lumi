import { render } from '@testing-library/react-native';
import { HabitHistory } from '@/app/components/HabitHistory';
import type { Habit } from '@/utils/database';

const habit: Habit = {
  id: 1,
  title: 'Read',
  color: '#FF6B6B',
  completions: { '2026-03-01': true, '2026-03-02': true },
  archived: false,
  position: 1,
  created_at: '2026-03-01T00:00:00.000Z',
};

describe('HabitHistory', () => {
  it('renders the calendar for the requested month', async () => {
    const { toJSON } = await render(
      <HabitHistory habit={habit} onClose={jest.fn()} initialMonth={3} initialYear={2026} />
    );

    expect(toJSON()).toBeTruthy();
  });

  it('renders without an initial month', async () => {
    const { toJSON } = await render(<HabitHistory habit={habit} onClose={jest.fn()} />);

    expect(toJSON()).toBeTruthy();
  });
});
