jest.mock('@/utils/database', () => {
  const db = {
    getAllTasks: jest.fn(),
    updateTask: jest.fn(),
  };
  (globalThis as any).__mockDb = db;
  return { db };
});

jest.mock('@/utils/tools', () => ({
  scheduleNotification: jest.fn(async () => 'scheduled'),
}));

jest.mock('@/utils/widgetData', () => ({
  updateTodayWidget: jest.fn(async () => undefined),
}));

import { DateTime } from 'luxon';
import notifee from '@notifee/react-native';
import { handleNotificationAction } from '@/utils/notificationActions';
import { scheduleNotification } from '@/utils/tools';

const db = (globalThis as any).__mockDb as {
  getAllTasks: jest.Mock;
  updateTask: jest.Mock;
};
const schedule = scheduleNotification as jest.Mock;
const notifeeMock = notifee as unknown as { cancelTriggerNotification: jest.Mock };

const task = {
  id: 1,
  title: 'Call mom',
  description: null,
  status: 'todo',
  due_date: null,
  reminder_date: '2026-03-05T09:00:00.000+05:30',
  created_at: '',
  completed_at: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-03-04T10:00:00+05:30'));
  db.getAllTasks.mockResolvedValue([task]);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('handleNotificationAction', () => {
  it('marks the task done and cancels its notification', async () => {
    const handled = await handleNotificationAction('done', 'task-1');

    expect(handled).toBe(true);
    expect(db.updateTask).toHaveBeenCalledWith(1, { status: 'done' });
    expect(notifeeMock.cancelTriggerNotification).toHaveBeenCalledWith('task-1');
  });

  it('snoozes for ten minutes and reschedules the same id', async () => {
    const handled = await handleNotificationAction('snooze', 'task-1');

    expect(handled).toBe(true);
    expect(notifeeMock.cancelTriggerNotification).toHaveBeenCalledWith('task-1');

    const [, updates] = db.updateTask.mock.calls[0];
    const snoozedUntil = DateTime.fromISO(updates.reminder_date);
    expect(snoozedUntil.toMillis()).toBe(
      DateTime.fromISO('2026-03-04T10:10:00', { zone: 'Asia/Kolkata' }).toMillis()
    );
    expect(schedule).toHaveBeenCalledWith(
      'Call mom',
      null,
      expect.anything(),
      'task-1'
    );
  });

  it('ignores non-task notifications and unknown actions', async () => {
    await expect(handleNotificationAction('done', 'recurring-1')).resolves.toBe(false);
    await expect(handleNotificationAction('other', 'task-1')).resolves.toBe(false);
    await expect(handleNotificationAction(undefined, 'task-1')).resolves.toBe(false);

    expect(db.updateTask).not.toHaveBeenCalled();
  });

  it('does nothing when the task no longer exists', async () => {
    db.getAllTasks.mockResolvedValue([]);

    await expect(handleNotificationAction('done', 'task-99')).resolves.toBe(false);
    expect(db.updateTask).not.toHaveBeenCalled();
  });
});
