import { render } from '@testing-library/react-native';
import ProductivityPatterns from '@/app/components/TaskHistoryChart';
import type { Task } from '@/utils/database';

const task = (id: number, overrides: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  status: 'done',
  created_at: '2026-03-01T10:00:00.000Z',
  completed_at: '2026-03-02T10:00:00.000Z',
  ...overrides,
});

describe('TaskHistoryChart', () => {
  it('shows an empty state without completed tasks', async () => {
    const { getByText } = await render(<ProductivityPatterns tasks={[]} />);

    expect(getByText('Productivity Patterns')).toBeTruthy();
    expect(getByText('No patterns to analyze yet')).toBeTruthy();
  });

  it('summarises completed tasks', async () => {
    const { getByText, queryByText } = await render(
      <ProductivityPatterns tasks={[task(1), task(2), task(3)]} />
    );

    expect(getByText('Total Tasks')).toBeTruthy();
    expect(getByText('Avg/Day')).toBeTruthy();
    expect(queryByText('No patterns to analyze yet')).toBeNull();
  });
});
