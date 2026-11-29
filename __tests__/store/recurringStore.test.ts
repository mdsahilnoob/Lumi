import { useRecurringStore } from '@/app/store/recurringStore';
import { clientTools } from '@/utils/tools';
import type { RecurringReminder } from '@/utils/database';

jest.mock('@/utils/tools', () => ({
  clientTools: {
    getAllRecurringReminders: jest.fn(),
    addRecurringReminder: jest.fn(),
    updateRecurringReminder: jest.fn(),
    deleteRecurringReminder: jest.fn(),
  },
}));

const tools = clientTools as unknown as {
  getAllRecurringReminders: jest.Mock;
  addRecurringReminder: jest.Mock;
  updateRecurringReminder: jest.Mock;
  deleteRecurringReminder: jest.Mock;
};

const reminder = (id: number, overrides: Partial<RecurringReminder> = {}): RecurringReminder => ({
  id,
  title: `Reminder ${id}`,
  description: null,
  rule_type: 'weekly',
  interval: null,
  day_of_week: 1,
  day_of_month: null,
  time_hour: 9,
  time_minute: 0,
  next_occurrence: '2026-03-04T09:00:00.000+05:30',
  active: true,
  created_at: '2026-03-01T00:00:00.000Z',
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  useRecurringStore.setState({ reminders: [], error: null });
});

describe('useRecurringStore basics', () => {
  it('refreshes the reminder list', async () => {
    tools.getAllRecurringReminders.mockResolvedValue({
      success: true,
      reminders: [reminder(1), reminder(2)],
    });

    await useRecurringStore.getState().refreshReminders();

    expect(useRecurringStore.getState().reminders.map(r => r.id)).toEqual([1, 2]);
  });

  it('appends a new reminder on success', async () => {
    const created = reminder(5);
    tools.addRecurringReminder.mockResolvedValue({ success: true, reminder: created });

    const result = await useRecurringStore.getState().addRecurring({
      title: 'Meds',
      rule_type: 'every_n_days',
      interval: 1,
      time_hour: 9,
      time_minute: 0,
      next_occurrence: '2026-03-05T09:00:00.000+05:30',
    });

    expect(result).toEqual({ success: true });
    expect(useRecurringStore.getState().reminders).toEqual([created]);
  });

  it('stores the error when a reminder cannot be created', async () => {
    tools.addRecurringReminder.mockResolvedValue({
      success: false,
      error: 'Notification permission required',
    });

    const result = await useRecurringStore.getState().addRecurring({
      title: 'Meds',
      rule_type: 'every_n_days',
      interval: 1,
      time_hour: 9,
      time_minute: 0,
      next_occurrence: '2026-03-05T09:00:00.000+05:30',
    });

    expect(result).toEqual({ success: false, error: 'Notification permission required' });
    expect(useRecurringStore.getState().error).toBe('Notification permission required');
  });

  it('replaces the matching reminder on update', async () => {
    useRecurringStore.setState({ reminders: [reminder(1), reminder(2)], error: null });
    const updated = reminder(1, { title: 'Renamed' });
    tools.updateRecurringReminder.mockResolvedValue({ success: true, reminder: updated });

    await useRecurringStore.getState().updateRecurring(1, { title: 'Renamed' });

    expect(useRecurringStore.getState().reminders[0].title).toBe('Renamed');
  });

  it('removes a deleted reminder', async () => {
    useRecurringStore.setState({ reminders: [reminder(1), reminder(2)], error: null });
    tools.deleteRecurringReminder.mockResolvedValue({ success: true });

    await useRecurringStore.getState().deleteRecurring(1);

    expect(useRecurringStore.getState().reminders.map(r => r.id)).toEqual([2]);
  });
});

describe('useRecurringStore.skipNext', () => {
  it('advances a weekly reminder by seven days', async () => {
    const current = reminder(1, { rule_type: 'weekly' });
    useRecurringStore.setState({ reminders: [current], error: null });
    tools.updateRecurringReminder.mockImplementation(async ({ id, next_occurrence }) => ({
      success: true,
      reminder: { ...current, id, next_occurrence },
    }));

    await useRecurringStore.getState().skipNext(1);

    expect(tools.updateRecurringReminder).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        next_occurrence: '2026-03-11T09:00:00.000+05:30',
      })
    );
  });

  it('advances a monthly reminder by one month', async () => {
    const current = reminder(1, {
      rule_type: 'monthly',
      day_of_week: null,
      day_of_month: 4,
    });
    useRecurringStore.setState({ reminders: [current], error: null });
    tools.updateRecurringReminder.mockImplementation(async ({ id, next_occurrence }) => ({
      success: true,
      reminder: { ...current, id, next_occurrence },
    }));

    await useRecurringStore.getState().skipNext(1);

    expect(tools.updateRecurringReminder).toHaveBeenCalledWith(
      expect.objectContaining({
        next_occurrence: '2026-04-04T09:00:00.000+05:30',
      })
    );
  });

  it('advances an every-N-days reminder by its interval', async () => {
    const current = reminder(1, {
      rule_type: 'every_n_days',
      interval: 3,
      day_of_week: null,
    });
    useRecurringStore.setState({ reminders: [current], error: null });
    tools.updateRecurringReminder.mockImplementation(async ({ id, next_occurrence }) => ({
      success: true,
      reminder: { ...current, id, next_occurrence },
    }));

    await useRecurringStore.getState().skipNext(1);

    expect(tools.updateRecurringReminder).toHaveBeenCalledWith(
      expect.objectContaining({
        next_occurrence: '2026-03-07T09:00:00.000+05:30',
      })
    );
  });

  it('does nothing for an unknown reminder id', async () => {
    await useRecurringStore.getState().skipNext(404);

    expect(tools.updateRecurringReminder).not.toHaveBeenCalled();
  });
});
