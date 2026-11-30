jest.mock('@/utils/database', () => {
  const db = {
    getAllTasks: jest.fn(),
    addTask: jest.fn(),
    updateTask: jest.fn(),
    deleteTask: jest.fn(),
    deleteCompletedTasks: jest.fn(),
    getTaskHistory: jest.fn(),
    getAllMemories: jest.fn(),
    addMemory: jest.fn(),
    updateMemory: jest.fn(),
    deleteMemory: jest.fn(),
    getAllHabits: jest.fn(),
    getArchivedHabits: jest.fn(),
    addHabit: jest.fn(),
    updateHabit: jest.fn(),
    deleteHabit: jest.fn(),
    getAllReflections: jest.fn(),
    addReflection: jest.fn(),
    updateReflection: jest.fn(),
    deleteReflection: jest.fn(),
    getAllRecurringReminders: jest.fn(),
    addRecurringReminder: jest.fn(),
    updateRecurringReminder: jest.fn(),
    deleteRecurringReminder: jest.fn(),
  };
  (globalThis as any).__mockDb = db;
  return { db };
});

jest.mock('@/utils/usageStats', () => ({
  checkUsagePermission: jest.fn(async () => true),
  getLastDayUsageStats: jest.fn(async () => []),
}));

jest.mock('@/app/store/habitStore', () => ({
  useHabitStore: { getState: jest.fn() },
  PASTEL_COLORS: [],
}));

import { DateTime } from 'luxon';
import notifee from '@notifee/react-native';
import { clientTools } from '@/utils/tools';
import { checkUsagePermission, getLastDayUsageStats } from '@/utils/usageStats';

const IST = 'Asia/Kolkata';
const NOW = DateTime.fromISO('2026-03-04T10:00:00', { zone: IST });

const db = (globalThis as any).__mockDb as Record<string, jest.Mock>;
const notifeeMock = notifee as unknown as {
  createTriggerNotification: jest.Mock;
  getNotificationSettings: jest.Mock;
  requestPermission: jest.Mock;
  getTriggerNotificationIds: jest.Mock;
  getTriggerNotifications: jest.Mock;
  cancelTriggerNotification: jest.Mock;
};

const task = (overrides: Record<string, any> = {}) => ({
  id: 1,
  title: 'Task',
  description: null,
  due_date: null,
  reminder_date: null,
  status: 'todo' as const,
  created_at: '2026-03-01T10:00:00.000Z',
  completed_at: null,
  ...overrides,
});

const memory = (overrides: Record<string, any> = {}) => ({
  id: 1,
  title: 'Note',
  content: 'Body',
  date: '2026-03-01T10:00:00.000Z',
  tags: ['idea'],
  created_at: '2026-03-01T10:00:00.000Z',
  ...overrides,
});

const habit = (overrides: Record<string, any> = {}) => ({
  id: 1,
  title: 'Read',
  completions: {},
  color: '#fff',
  archived: false,
  position: 1,
  created_at: '2026-03-01T10:00:00.000Z',
  ...overrides,
});

const reflection = (overrides: Record<string, any> = {}) => ({
  id: 1,
  date: '2026-03-04',
  content: 'Good day',
  created_at: '2026-03-04T21:00:00.000Z',
  ...overrides,
});

const recurring = (overrides: Record<string, any> = {}) => ({
  id: 1,
  title: 'Meds',
  description: null,
  rule_type: 'weekly',
  interval: null,
  day_of_week: 1,
  day_of_month: null,
  time_hour: 9,
  time_minute: 0,
  next_occurrence: '2026-03-08T09:00:00.000+05:30',
  active: true,
  created_at: '2026-03-01T00:00:00.000Z',
  ...overrides,
});

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(NOW.toJSDate());
  jest.clearAllMocks();

  db.getAllTasks.mockResolvedValue([]);
  db.addTask.mockImplementation(async (data: any) => task({ ...data, id: 10 }));
  db.getTaskHistory.mockResolvedValue([]);
  db.getAllMemories.mockResolvedValue([]);
  db.addMemory.mockImplementation(async (data: any) => memory({ ...data, id: 20 }));
  db.getAllHabits.mockResolvedValue([]);
  db.getArchivedHabits.mockResolvedValue([]);
  db.addHabit.mockImplementation(async (data: any) => habit({ ...data, id: 30 }));
  db.getAllReflections.mockResolvedValue([]);
  db.addReflection.mockImplementation(async (data: any) => reflection({ ...data, id: 40 }));
  db.getAllRecurringReminders.mockResolvedValue([]);
  db.addRecurringReminder.mockImplementation(async (data: any) =>
    recurring({ ...data, id: 50 })
  );

  notifeeMock.getNotificationSettings.mockResolvedValue({ authorizationStatus: 1 });
  notifeeMock.requestPermission.mockResolvedValue({ authorizationStatus: 1 });
  notifeeMock.getTriggerNotificationIds.mockResolvedValue([]);
  notifeeMock.getTriggerNotifications.mockResolvedValue([]);
  notifeeMock.createTriggerNotification.mockResolvedValue('notification-id');

  (checkUsagePermission as jest.Mock).mockResolvedValue(true);
  (getLastDayUsageStats as jest.Mock).mockResolvedValue([]);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('task tools', () => {
  it('hides completed tasks older than today but keeps today/future ones', async () => {
    db.getAllTasks.mockResolvedValue([
      task({ id: 1 }),
      task({ id: 2, status: 'done', due_date: '2026-03-04T09:00:00.000+05:30' }),
      task({ id: 3, status: 'done', due_date: '2026-03-03T09:00:00.000+05:30' }),
      task({ id: 4, status: 'done' }),
    ]);

    const result = await clientTools.getAllTasks();

    expect(result.success).toBe(true);
    expect(result.tasks!.map((t: any) => t.id)).toEqual([1, 2]);
  });

  it('returns only future reminders', async () => {
    db.getAllTasks.mockResolvedValue([
      task({ id: 1, reminder_date: '2026-03-05T09:00:00.000+05:30' }),
      task({ id: 2, reminder_date: '2026-03-03T09:00:00.000+05:30' }),
      task({ id: 3 }),
    ]);

    const result = await clientTools.getReminders();

    expect(result.reminders.map((t: any) => t.id)).toEqual([1]);
  });

  it('adds a task without scheduling anything when there is no reminder', async () => {
    await clientTools.addTask({ title: 'No reminder', status: 'todo' } as any);

    expect(db.addTask).toHaveBeenCalledWith({ title: 'No reminder', status: 'todo' });
    expect(notifeeMock.createTriggerNotification).not.toHaveBeenCalled();
  });

  it('schedules a future reminder', async () => {
    const data = {
      title: 'Call mom',
      status: 'todo',
      reminder_date: '2026-03-05T09:00:00.000+05:30',
    };

    const result = await clientTools.addTask(data as any);

    expect(result.success).toBe(true);
    expect(notifeeMock.createTriggerNotification).toHaveBeenCalledTimes(1);
    expect(db.addTask).toHaveBeenCalledWith(data);
  });

  it('moves a past reminder to 9 PM today', async () => {
    const data = {
      title: 'Late task',
      status: 'todo',
      reminder_date: '2026-03-03T09:00:00.000+05:30',
    };

    await clientTools.addTask(data as any);

    expect(db.addTask).toHaveBeenCalledWith(
      expect.objectContaining({
        reminder_date: '2026-03-04T21:00:00.000+05:30',
      })
    );
  });

  it('refuses to add a reminder without notification permission', async () => {
    notifeeMock.getNotificationSettings.mockResolvedValue({ authorizationStatus: 0 });
    notifeeMock.requestPermission.mockResolvedValue({ authorizationStatus: 0 });

    const result = await clientTools.addTask({
      title: 'Needs permission',
      status: 'todo',
      reminder_date: '2026-03-05T09:00:00.000+05:30',
    } as any);

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/permission/i);
    expect(db.addTask).not.toHaveBeenCalled();
  });

  it('duplicates a task without carrying over its reminder or pin', async () => {
    db.getAllTasks.mockResolvedValue([
      task({
        id: 1,
        title: 'Call mom',
        tags: ['family'],
        pinned: true,
        reminder_date: '2026-03-05T09:00:00.000+05:30',
      }),
    ]);
    db.addTask.mockImplementation(async (data: any) => ({ ...data, id: 2 }));

    const result = await clientTools.duplicateTask({ id: 1 });

    expect(result.success).toBe(true);
    expect(db.addTask).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Call mom (copy)',
        status: 'todo',
        reminder_date: null,
        pinned: false,
        tags: ['family'],
      })
    );
  });

  it('clears completed tasks through the database', async () => {
    db.deleteCompletedTasks.mockResolvedValue(3);

    const result = await clientTools.clearCompletedTasks();

    expect(result).toEqual({ success: true, count: 3 });
  });

  it('duplicates a note with its tags but without pin/archive flags', async () => {
    db.getAllMemories.mockResolvedValue([
      memory({ id: 1, title: 'Plan', tags: ['work'], pinned: true, archived: true }),
    ]);
    db.addMemory.mockResolvedValue(memory({ id: 2, title: 'Plan (copy)' }));

    const result = await clientTools.duplicateMemory({ id: 1 });

    expect(result.success).toBe(true);
    expect(db.addMemory).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Plan (copy)',
        tags: ['work'],
        pinned: false,
        archived: false,
      })
    );
  });

  it('cancels pending notifications when a reminder task is completed', async () => {
    db.getAllTasks.mockResolvedValue([
      task({ id: 1, reminder_date: '2026-03-05T09:00:00.000+05:30' }),
    ]);
    notifeeMock.getTriggerNotificationIds.mockResolvedValue(['a', 'b']);

    await clientTools.updateTask({ id: 1, status: 'done' });

    expect(notifeeMock.cancelTriggerNotification).toHaveBeenCalledWith('task-1');
    expect(db.updateTask).toHaveBeenCalledWith(1, { status: 'done' });
  });

  it('re-arms the notification when a task is reopened', async () => {
    db.getAllTasks.mockResolvedValue([
      task({ id: 1, reminder_date: '2026-03-05T09:00:00.000+05:30' }),
    ]);

    await clientTools.updateTask({ id: 1, status: 'todo' });

    expect(notifeeMock.createTriggerNotification).toHaveBeenCalledTimes(1);
  });

  it('cancels and reschedules when the reminder date changes', async () => {
    db.getAllTasks.mockResolvedValue([
      task({ id: 1, reminder_date: '2026-03-05T09:00:00.000+05:30' }),
    ]);
    notifeeMock.getTriggerNotificationIds.mockResolvedValue(['old']);

    await clientTools.updateTask({
      id: 1,
      reminder_date: '2026-03-06T10:00:00.000+05:30',
    });

    expect(notifeeMock.cancelTriggerNotification).toHaveBeenCalledWith('task-1');
    expect(notifeeMock.createTriggerNotification).toHaveBeenCalledTimes(1);
  });

  it('deletes a task and cancels its trigger notifications', async () => {
    db.getAllTasks.mockResolvedValue([
      task({ id: 7, reminder_date: '2026-03-05T09:00:00.000+05:30' }),
    ]);
    notifeeMock.getTriggerNotificationIds.mockResolvedValue(['x']);

    const result = await clientTools.deleteTask({ id: 7 });

    expect(result.success).toBe(true);
    expect(notifeeMock.cancelTriggerNotification).toHaveBeenCalledWith('task-7');
    expect(db.deleteTask).toHaveBeenCalledWith(7);
  });

  it('cancels only its own notification when deleting a task without a reminder', async () => {
    db.getAllTasks.mockResolvedValue([task({ id: 7 })]);

    await clientTools.deleteTask({ id: 7 });

    expect(notifeeMock.cancelTriggerNotification).toHaveBeenCalledWith('task-7');
    expect(notifeeMock.getTriggerNotificationIds).not.toHaveBeenCalled();
  });

  it('delegates task history with the requested window', async () => {
    await clientTools.getTaskHistory(7);

    expect(db.getTaskHistory).toHaveBeenCalledWith(7);
  });
});

describe('memory tools', () => {
  it('adds a memory with the current timestamp', async () => {
    const result = await clientTools.addMemory({
      title: 'Idea',
      content: 'Body',
      tags: ['idea'],
    });

    expect(result).toEqual({ success: true, id: 20 });
    expect(db.addMemory).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Idea',
        content: 'Body',
        tags: ['idea'],
        date: NOW.toUTC().toISO(),
      })
    );
  });

  it('converts string ids to numbers on update and delete', async () => {
    await clientTools.updateMemory({ id: '3', title: 'New' });
    await clientTools.deleteMemory({ id: '3' });

    expect(db.updateMemory).toHaveBeenCalledWith(3, {
      title: 'New',
      content: undefined,
      tags: undefined,
    });
    expect(db.deleteMemory).toHaveBeenCalledWith(3);
  });

  it('searches title, content and tags case-insensitively', async () => {
    db.getAllMemories.mockResolvedValue([
      memory({ id: 1, title: 'Trip plan' }),
      memory({ id: 2, title: 'Other', content: 'PLAN the week' }),
      memory({ id: 3, title: 'Other', content: 'x', tags: ['planning'] }),
      memory({ id: 4, title: 'Nope', content: 'nothing', tags: ['misc'] }),
    ]);

    const result = await clientTools.searchMemories({ q: 'plan' });

    expect(result.memories!.map((m: any) => m.id)).toEqual([1, 2, 3]);
  });

  it('returns all memories with a total count', async () => {
    db.getAllMemories.mockResolvedValue([memory({ id: 1 }), memory({ id: 2 })]);

    const result = await clientTools.getAllMemories();

    expect(result.totalResults).toBe(2);
  });
});

describe('habit tools', () => {
  it('defaults to the first pastel colour', async () => {
    await clientTools.addHabit({ title: 'Stretch' });

    expect(db.addHabit).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Stretch', color: '#FFB3BA', completions: {} })
    );
  });

  it('passes a custom colour through', async () => {
    await clientTools.addHabit({ title: 'Read', color: '#000000' });

    expect(db.addHabit).toHaveBeenCalledWith(expect.objectContaining({ color: '#000000' }));
  });

  it('only forwards provided fields on update', async () => {
    await clientTools.updateHabit({ id: '4', title: 'Renamed' });

    expect(db.updateHabit).toHaveBeenCalledWith(4, { title: 'Renamed' });
  });

  it('converts ids on delete and reads archived habits', async () => {
    db.getArchivedHabits.mockResolvedValue([habit({ archived: true })]);

    await clientTools.deleteHabit({ id: '4' });
    const archived = await clientTools.getArchivedHabits();

    expect(db.deleteHabit).toHaveBeenCalledWith(4);
    expect(archived.habits).toHaveLength(1);
  });
});

describe('reflection tools', () => {
  it('adds, updates and deletes reflections', async () => {
    await clientTools.addReflection({ date: '2026-03-04', content: 'Good' });
    await clientTools.updateReflection({ id: 1, content: 'Edited' });
    await clientTools.deleteReflection({ id: 1 });

    expect(db.addReflection).toHaveBeenCalledWith({ date: '2026-03-04', content: 'Good' });
    expect(db.updateReflection).toHaveBeenCalledWith(1, { content: 'Edited' });
    expect(db.deleteReflection).toHaveBeenCalledWith(1);
  });

  it('skip undefined fields on update', async () => {
    await clientTools.updateReflection({ id: 1, date: '2026-03-05' });

    expect(db.updateReflection).toHaveBeenCalledWith(1, { date: '2026-03-05' });
  });
});

describe('recurring reminder tools', () => {
  it('advances an overdue weekly reminder and schedules it', async () => {
    db.getAllRecurringReminders.mockResolvedValue([
      recurring({ next_occurrence: '2026-03-01T09:00:00.000+05:30' }),
    ]);

    const result = await clientTools.getAllRecurringReminders();

    expect(db.updateRecurringReminder).toHaveBeenCalledWith(1, {
      next_occurrence: '2026-03-08T09:00:00.000+05:30',
    });
    expect(notifeeMock.createTriggerNotification).toHaveBeenCalled();
    expect(result.reminders![0].next_occurrence).toBe('2026-03-08T09:00:00.000+05:30');
  });

  it('normalises a past next_occurrence when creating', async () => {
    await clientTools.addRecurringReminder({
      title: 'Meds',
      rule_type: 'every_n_days',
      interval: 1,
      time_hour: 9,
      time_minute: 0,
      next_occurrence: '2026-03-01T09:00:00.000+05:30',
    } as any);

    expect(db.addRecurringReminder).toHaveBeenCalledWith(
      expect.objectContaining({ next_occurrence: '2026-03-05T09:00:00.000+05:30' })
    );
  });

  it('cancels triggers and reschedules on update', async () => {
    db.updateRecurringReminder.mockResolvedValue(undefined);
    db.getAllRecurringReminders.mockResolvedValue([recurring()]);
    notifeeMock.getTriggerNotificationIds.mockResolvedValue(['old']);

    const result = await clientTools.updateRecurringReminder({ id: 1, title: 'Renamed' });

    expect(notifeeMock.cancelTriggerNotification).toHaveBeenCalledWith('recurring-1');
    expect(notifeeMock.createTriggerNotification).toHaveBeenCalledTimes(1);
    expect(result.success).toBe(true);
  });

  it('cancels triggers and deletes a recurring reminder', async () => {
    notifeeMock.getTriggerNotificationIds.mockResolvedValue(['a']);

    const result = await clientTools.deleteRecurringReminder({ id: 1 });

    expect(notifeeMock.cancelTriggerNotification).toHaveBeenCalledWith('recurring-1');
    expect(db.deleteRecurringReminder).toHaveBeenCalledWith(1);
    expect(result.success).toBe(true);
  });
});

describe('usage tools', () => {
  it('returns an error without usage permission', async () => {
    (checkUsagePermission as jest.Mock).mockResolvedValue(false);

    const result = await clientTools.getUsageStats();

    expect(result.success).toBe(false);
    expect(getLastDayUsageStats).not.toHaveBeenCalled();
  });

  it('returns stats when permission is granted', async () => {
    (getLastDayUsageStats as jest.Mock).mockResolvedValue([{ appName: 'Chrome' }]);

    const result = await clientTools.getUsageStats();

    expect(result.success).toBe(true);
    expect(result.appUsageStats).toEqual([{ appName: 'Chrome' }]);
  });
});

describe('recurring tasks', () => {
  it('creates the next occurrence when a recurring task is completed', async () => {
    db.getAllTasks.mockResolvedValue([
      task({
        id: 1,
        title: 'Water plants',
        due_date: '2026-03-04T09:00:00.000+05:30',
        reminder_date: '2026-03-04T09:00:00.000+05:30',
        recurrence: 'daily',
        recurrence_interval: 1,
      }),
    ]);
    db.addTask.mockResolvedValue(
      task({
        id: 2,
        title: 'Water plants',
        due_date: '2026-03-05T09:00:00.000+05:30',
        recurrence: 'daily',
      })
    );

    await clientTools.updateTask({ id: 1, status: 'done' });

    expect(db.addTask).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Water plants',
        status: 'todo',
        recurrence: 'daily',
        due_date: '2026-03-05T09:00:00.000+05:30',
      })
    );
    expect(notifeeMock.createTriggerNotification).toHaveBeenCalled();
  });

  it('does not clone a task without a recurrence rule', async () => {
    db.getAllTasks.mockResolvedValue([task({ id: 1 })]);
    db.addTask.mockClear();

    await clientTools.updateTask({ id: 1, status: 'done' });

    expect(db.addTask).not.toHaveBeenCalled();
  });
});

describe('habit goals', () => {
  it('forwards goal_per_week on update', async () => {
    await clientTools.updateHabit({ id: '4', goal_per_week: 5 });

    expect(db.updateHabit).toHaveBeenCalledWith(4, { goal_per_week: 5 });
  });
});
