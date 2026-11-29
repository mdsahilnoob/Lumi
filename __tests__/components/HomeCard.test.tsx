import { fireEvent, render } from '@testing-library/react-native';
import { ListTodo, NotebookPen } from '@/lib/icons';
import HomeCard from '@/app/components/HomeCard';

describe('HomeCard', () => {
  it('renders the title and subtitle', async () => {
    const { getByText } = await render(
      <HomeCard title="Tasks" icon={ListTodo} onPress={jest.fn()} />
    );

    expect(getByText('Tasks')).toBeTruthy();
    expect(getByText('Todos and reminders')).toBeTruthy();
  });

  it('renders the correct subtitle for each section', async () => {
    const titles: Array<[string, string]> = [
      ['Notes', 'Capture ideas'],
      ['Streaks', 'Build routines'],
      ['Reflections', 'Daily check-in'],
    ];

    for (const [title, subtitle] of titles) {
      const { getByText, unmount } = await render(
        <HomeCard title={title} icon={NotebookPen} onPress={jest.fn()} />
      );
      expect(getByText(subtitle)).toBeTruthy();
      await unmount();
    }
  });

  it('calls onPress when tapped', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(
      <HomeCard title="Tasks" icon={ListTodo} onPress={onPress} />
    );

    await fireEvent.press(getByText('Tasks'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress while disabled', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(
      <HomeCard title="Tasks" icon={ListTodo} onPress={onPress} disabled />
    );

    await fireEvent.press(getByText('Tasks'));

    expect(onPress).not.toHaveBeenCalled();
  });
});
