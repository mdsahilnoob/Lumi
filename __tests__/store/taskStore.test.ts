import { useTaskStore } from '@/app/store/taskStore';
import { clientTools } from '@/utils/tools';
import type { Task } from '@/utils/database';

jest.mock('@/utils/tools', () => ({
  clientTools: {
    addTask: jest.fn(),
    updateTask: jest.fn(),
    deleteTask: jest.fn(),
    getAllTasks: jest.fn(),
  },
}));

const tools = clientTools as unknown as {
  addTask: jest.Mock;
  updateTask: jest.Mock;
  deleteTask: jest.Mock;
  getAllTasks: jest.Mock;
};

const makeTask = (id: number, overrides: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  description: null,
  due_date: null,
  reminder_date: null,
  status: 'todo',
  created_at: '2026-03-01T10:00:00.000Z',
  completed_at: null,
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  useTaskStore.setState({ tasks: [], error: null });
});

describe('useTaskStore.addTask', () => {
  it('appends the created task and tags it with type "task"', async () => {
    const created = makeTask(5, { title: 'Ship the release' });
    tools.addTask.mockResolvedValue({ success: true, task: created });

    const result = await useTaskStore.getState().addTask({
      title: 'Ship the release',
      status: 'todo',
      created_at: '2026-03-01T10:00:00.000Z',
    });

    expect(result).toEqual({ success: true });
    expect(useTaskStore.getState().tasks).toEqual([{ ...created, type: 'task' }]);
    expect(useTaskStore.getState().error).toBeNull();
  });

  it('stores the error and returns failure when the tool rejects', async () => {
    tools.addTask.mockResolvedValue({ success: false, error: 'Notification permission required' });

    const result = await useTaskStore.getState().addTask({
      title: 'Needs a reminder',
      status: 'todo',
      created_at: '2026-03-01T10:00:00.000Z',
    });

    expect(result).toEqual({ success: false, error: 'Notification permission required' });
    expect(useTaskStore.getState().error).toBe('Notification permission required');
    expect(useTaskStore.getState().tasks).toHaveLength(0);
  });

  it('clears a previous error before a new attempt', async () => {
    useTaskStore.setState({ error: 'old error' });
    tools.addTask.mockResolvedValue({ success: true, task: makeTask(1) });

    await useTaskStore.getState().addTask({
      title: 'Retry',
      status: 'todo',
      created_at: '2026-03-01T10:00:00.000Z',
    });

    expect(useTaskStore.getState().error).toBeNull();
  });
});

describe('useTaskStore.updateTask', () => {
  it('replaces only the matching task in state', async () => {
    const first = { ...makeTask(1), type: 'task' as const };
    const second = { ...makeTask(2), type: 'task' as const };
    useTaskStore.setState({ tasks: [first, second], error: null });

    const updated = makeTask(2, { title: 'Renamed', status: 'done' });
    tools.updateTask.mockResolvedValue({ success: true, task: updated });

    await useTaskStore.getState().updateTask(2, { title: 'Renamed', status: 'done' });

    expect(useTaskStore.getState().tasks[0]).toEqual(first);
    expect(useTaskStore.getState().tasks[1]).toEqual({ ...updated, type: 'task' });
  });

  it('leaves state untouched when the tool fails', async () => {
    const first = { ...makeTask(1), type: 'task' as const };
    useTaskStore.setState({ tasks: [first], error: null });
    tools.updateTask.mockResolvedValue({ success: false, error: 'DB write failed' });

    await useTaskStore.getState().updateTask(1, { title: 'Nope' });

    expect(useTaskStore.getState().tasks).toEqual([first]);
    expect(useTaskStore.getState().error).toBe('DB write failed');
  });
});

describe('useTaskStore.deleteTask', () => {
  it('removes the task from state on success', async () => {
    useTaskStore.setState({
      tasks: [
        { ...makeTask(1), type: 'task' },
        { ...makeTask(2), type: 'task' },
      ],
      error: null,
    });
    tools.deleteTask.mockResolvedValue({ success: true });

    await useTaskStore.getState().deleteTask(1);

    expect(useTaskStore.getState().tasks.map(t => t.id)).toEqual([2]);
  });

  it('keeps the task when deletion fails', async () => {
    const first = { ...makeTask(1), type: 'task' as const };
    useTaskStore.setState({ tasks: [first], error: null });
    tools.deleteTask.mockResolvedValue({ success: false, error: 'DB error' });

    await useTaskStore.getState().deleteTask(1);

    expect(useTaskStore.getState().tasks).toEqual([first]);
    expect(useTaskStore.getState().error).toBe('DB error');
  });
});

describe('useTaskStore.refreshTasks', () => {
  it('sorts dated tasks ascending, then undated tasks newest-first', async () => {
    const dueLater = makeTask(1, { due_date: '2026-03-10T09:00:00.000Z' });
    const dueSooner = makeTask(2, { due_date: '2026-03-05T09:00:00.000Z' });
    const undatedOld = makeTask(3, { created_at: '2026-03-01T10:00:00.000Z' });
    const undatedNew = makeTask(4, { created_at: '2026-03-03T10:00:00.000Z' });
    const reminderOnly = makeTask(5, { reminder_date: '2026-03-06T09:00:00.000Z' });

    tools.getAllTasks.mockResolvedValue({
      success: true,
      tasks: [dueLater, dueSooner, undatedOld, undatedNew, reminderOnly],
    });

    await useTaskStore.getState().refreshTasks();

    expect(useTaskStore.getState().tasks.map(t => t.id)).toEqual([2, 5, 1, 4, 3]);
  });

  it('uses reminder_date when due_date is missing', async () => {
    const noDue = makeTask(1, { reminder_date: '2026-03-09T09:00:00.000Z' });
    const withDue = makeTask(2, { due_date: '2026-03-05T09:00:00.000Z' });

    tools.getAllTasks.mockResolvedValue({ success: true, tasks: [noDue, withDue] });

    await useTaskStore.getState().refreshTasks();

    expect(useTaskStore.getState().tasks.map(t => t.id)).toEqual([2, 1]);
  });

  it('does not clobber existing tasks when the refresh fails', async () => {
    const existing = { ...makeTask(1), type: 'task' as const };
    useTaskStore.setState({ tasks: [existing], error: null });
    tools.getAllTasks.mockResolvedValue({ success: false, error: 'DB unavailable' });

    await useTaskStore.getState().refreshTasks();

    expect(useTaskStore.getState().tasks).toEqual([existing]);
  });
});
