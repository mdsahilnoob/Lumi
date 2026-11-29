import { render } from '@testing-library/react-native';
import RecentTimeline from '@/app/components/RecentTimeline';
import type { Task } from '@/utils/database';

const task = (id: number, overrides: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  status: 'done',
  created_at: '2026-03-01T10:00:00.000Z',
  completed_at: '2026-03-02T10:00:00.000Z',
  ...overrides,
});

describe('RecentTimeline', () => {
  it('shows an empty state without completed tasks', async () => {
    const { getByText } = await render(<RecentTimeline tasks={[]} />);

    expect(getByText('Recent Activity')).toBeTruthy();
    expect(getByText('No completed tasks yet')).toBeTruthy();
  });

  it('renders completed task titles', async () => {
    const { getByText } = await render(
      <RecentTimeline tasks={[task(1, { title: 'Ship it' }), task(2, { title: 'Write docs' })]} />
    );

    expect(getByText('Ship it')).toBeTruthy();
    expect(getByText('Write docs')).toBeTruthy();
  });

  it('respects the limit prop', async () => {
    const { getByText, queryByText } = await render(
      <RecentTimeline tasks={[task(1, { title: 'First' }), task(2, { title: 'Second' })]} limit={1} />
    );

    expect(getByText('First')).toBeTruthy();
    expect(queryByText('Second')).toBeNull();
  });
});
