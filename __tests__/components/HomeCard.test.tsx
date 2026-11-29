import { fireEvent, render } from '@testing-library/react-native';
import HomeCard from '@/app/components/HomeCard';

describe('HomeCard', () => {
  it('renders the title, subtitle and icon', async () => {
    const { getByText } = await render(
      <HomeCard title="Tasks" icon="checkmark-circle-outline" onPress={jest.fn()} />
    );

    expect(getByText('Tasks')).toBeTruthy();
    expect(getByText('For your todos and reminders')).toBeTruthy();
  });

  it('renders the correct subtitle for each section', async () => {
    const titles: Array<[string, string]> = [
      ['Notes', 'For your notes and ideas'],
      ['Streaks', 'For your streaks and routines'],
      ['Reflections', 'For your daily reflections'],
    ];

    for (const [title, subtitle] of titles) {
      const { getByText, unmount } = await render(
        <HomeCard title={title} icon="ellipse-outline" onPress={jest.fn()} />
      );
      expect(getByText(subtitle)).toBeTruthy();
      await unmount();
    }
  });

  it('calls onPress when tapped', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(
      <HomeCard title="Tasks" icon="checkmark-circle-outline" onPress={onPress} />
    );

    await fireEvent.press(getByText('Tasks'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress while disabled', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(
      <HomeCard title="Tasks" icon="checkmark-circle-outline" onPress={onPress} disabled />
    );

    await fireEvent.press(getByText('Tasks'));

    expect(onPress).not.toHaveBeenCalled();
  });
});
