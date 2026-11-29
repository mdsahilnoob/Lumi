import { render } from '@testing-library/react-native';
import { HabitHeatmap } from '@/app/components/HabitHeatmap';
import type { Habit } from '@/utils/database';

const habit: Habit = {
  id: 1,
  title: 'Read',
  color: '#FF6B6B',
  completions: { '2026-03-04': true },
  archived: false,
  position: 1,
  created_at: '2026-03-01T00:00:00.000Z',
};

describe('HabitHeatmap', () => {
  it('renders the heatmap for selected habits', async () => {
    const { getByText } = await render(
      <HabitHeatmap habits={[habit]} selectedHabits={[1]} />
    );

    expect(getByText('Activity Heatmap')).toBeTruthy();
  });

  it('shows an empty state when nothing is selected', async () => {
    const { getByText } = await render(<HabitHeatmap habits={[habit]} selectedHabits={[]} />);

    expect(getByText('Select streaks to view heatmap')).toBeTruthy();
  });

  it('accepts each view mode', async () => {
    for (const mode of ['stripes', 'blend', 'dots', 'intensity'] as const) {
      const { getByText, unmount } = await render(
        <HabitHeatmap habits={[habit]} selectedHabits={[1]} viewMode={mode} />
      );
      expect(getByText('Activity Heatmap')).toBeTruthy();
      await unmount();
    }
  });
});
