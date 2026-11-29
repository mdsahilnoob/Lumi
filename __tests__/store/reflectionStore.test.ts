import { useReflectionStore } from '@/app/store/reflectionStore';
import { clientTools } from '@/utils/tools';
import { ReflectionReminderService } from '@/utils/reflectionReminder';
import type { Reflection } from '@/utils/database';

jest.mock('@/utils/tools', () => ({
  clientTools: {
    addReflection: jest.fn(),
    updateReflection: jest.fn(),
    deleteReflection: jest.fn(),
    getAllReflections: jest.fn(),
  },
}));

jest.mock('@/utils/reflectionReminder', () => ({
  ReflectionReminderService: {
    onReflectionAdded: jest.fn(),
    checkAndScheduleReminder: jest.fn(),
    init: jest.fn(),
    testInstantNotification: jest.fn(),
  },
}));

const tools = clientTools as unknown as {
  addReflection: jest.Mock;
  updateReflection: jest.Mock;
  deleteReflection: jest.Mock;
  getAllReflections: jest.Mock;
};

const reminders = ReflectionReminderService as unknown as {
  onReflectionAdded: jest.Mock;
  checkAndScheduleReminder: jest.Mock;
};

const reflection = (id: number, overrides: Partial<Reflection> = {}): Reflection => ({
  id,
  date: '2026-03-04',
  content: 'A calm day',
  created_at: '2026-03-04T21:00:00.000Z',
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  useReflectionStore.setState({ reflections: [] });
});

describe('useReflectionStore.addReflection', () => {
  it('creates a new entry when the day is empty', async () => {
    tools.addReflection.mockResolvedValue({ success: true, reflection: reflection(5) });

    await useReflectionStore.getState().addReflection('2026-03-04', 'A calm day');

    expect(tools.addReflection).toHaveBeenCalledWith({
      date: '2026-03-04',
      content: 'A calm day',
    });
    expect(useReflectionStore.getState().reflections).toEqual([reflection(5)]);
    expect(reminders.onReflectionAdded).toHaveBeenCalled();
  });

  it('appends to an existing reflection for the same day', async () => {
    useReflectionStore.setState({
      reflections: [reflection(1, { content: 'Morning entry' })],
    });
    tools.updateReflection.mockResolvedValue({ success: true });

    await useReflectionStore.getState().addReflection('2026-03-04', 'Evening entry');

    expect(tools.addReflection).not.toHaveBeenCalled();
    expect(tools.updateReflection).toHaveBeenCalledWith({
      id: 1,
      content: 'Morning entry\n\nEvening entry',
    });
    expect(useReflectionStore.getState().reflections[0].content).toBe(
      'Morning entry\n\nEvening entry'
    );
    expect(reminders.onReflectionAdded).toHaveBeenCalled();
  });

  it('treats two ISO timestamps on the same day as one entry', async () => {
    useReflectionStore.setState({
      reflections: [reflection(1, { date: '2026-03-04T08:00:00.000+05:30' })],
    });
    tools.updateReflection.mockResolvedValue({ success: true });

    await useReflectionStore.getState().addReflection('2026-03-04T22:00:00.000+05:30', 'Late');

    expect(tools.updateReflection).toHaveBeenCalled();
    expect(tools.addReflection).not.toHaveBeenCalled();
  });

  it('does not touch state when the create fails', async () => {
    tools.addReflection.mockResolvedValue({ success: false, error: 'DB error' });

    await useReflectionStore.getState().addReflection('2026-03-04', 'Nope');

    expect(useReflectionStore.getState().reflections).toEqual([]);
    expect(reminders.onReflectionAdded).not.toHaveBeenCalled();
  });
});

describe('useReflectionStore.refreshReflections', () => {
  it('sorts newest first and asks the reminder service to re-evaluate', async () => {
    tools.getAllReflections.mockResolvedValue({
      success: true,
      reflections: [
        reflection(1, { date: '2026-03-01' }),
        reflection(2, { date: '2026-03-04' }),
        reflection(3, { date: '2026-03-02' }),
      ],
    });

    await useReflectionStore.getState().refreshReflections();

    expect(useReflectionStore.getState().reflections.map(r => r.id)).toEqual([2, 3, 1]);
    expect(reminders.checkAndScheduleReminder).toHaveBeenCalled();
  });

  it('leaves the list untouched on failure', async () => {
    const existing = reflection(1);
    useReflectionStore.setState({ reflections: [existing] });
    tools.getAllReflections.mockResolvedValue({ success: false, error: 'DB error' });

    await useReflectionStore.getState().refreshReflections();

    expect(useReflectionStore.getState().reflections).toEqual([existing]);
  });
});

describe('useReflectionStore.updateReflection / deleteReflection', () => {
  it('updates the matching entry in state', async () => {
    useReflectionStore.setState({ reflections: [reflection(1), reflection(2)] });
    tools.updateReflection.mockResolvedValue({ success: true });

    await useReflectionStore.getState().updateReflection(2, { content: 'Edited' });

    expect(useReflectionStore.getState().reflections[1].content).toBe('Edited');
    expect(tools.updateReflection).toHaveBeenCalledWith({ id: 2, content: 'Edited' });
  });

  it('removes a deleted entry', async () => {
    useReflectionStore.setState({ reflections: [reflection(1), reflection(2)] });
    tools.deleteReflection.mockResolvedValue({ success: true });

    await useReflectionStore.getState().deleteReflection(1);

    expect(useReflectionStore.getState().reflections.map(r => r.id)).toEqual([2]);
  });
});
