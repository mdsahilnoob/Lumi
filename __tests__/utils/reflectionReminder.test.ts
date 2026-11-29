/**
 * Daily reflection reminder service.
 *
 * `tools.ts` is mocked so these tests focus on the scheduling decisions:
 * preference handling, permission gating, "already reflected today", and the
 * 9 PM boundary.
 */

jest.mock('@/utils/tools', () => ({
  scheduleNotification: jest.fn(async () => 'scheduled-id'),
  checkNotificationPermission: jest.fn(async () => true),
  sendInstantNotification: jest.fn(async () => undefined),
  clientTools: {
    getAllReflections: jest.fn(async () => ({ success: true, reflections: [] })),
  },
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee from '@notifee/react-native';
import { DateTime } from 'luxon';
import { ReflectionReminderService } from '@/utils/reflectionReminder';
import {
  scheduleNotification,
  checkNotificationPermission,
  clientTools,
} from '@/utils/tools';

const IST = 'Asia/Kolkata';

const schedule = scheduleNotification as jest.Mock;
const permission = checkNotificationPermission as jest.Mock;
const getAllReflections = (clientTools as unknown as { getAllReflections: jest.Mock })
  .getAllReflections;
const notifeeMock = notifee as unknown as {
  getTriggerNotificationIds: jest.Mock;
  getTriggerNotifications: jest.Mock;
  cancelTriggerNotification: jest.Mock;
};

/** The public entry point is fire-and-forget; call the worker directly. */
const runService = () => (ReflectionReminderService as any).runInBackground();

const setNow = (iso: string) => {
  jest.useFakeTimers();
  jest.setSystemTime(DateTime.fromISO(iso, { zone: IST }).toJSDate());
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();

  permission.mockResolvedValue(true);
  getAllReflections.mockResolvedValue({ success: true, reflections: [] });
  notifeeMock.getTriggerNotificationIds.mockResolvedValue([]);
  notifeeMock.getTriggerNotifications.mockResolvedValue([]);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('ReflectionReminderService', () => {
  it('does nothing when the user disabled reflection reminders', async () => {
    setNow('2026-03-04T10:00:00');
    await AsyncStorage.setItem('reflectionRemindersEnabled', 'false');

    await runService();

    expect(schedule).not.toHaveBeenCalled();
    expect(permission).not.toHaveBeenCalled();
  });

  it('does nothing when notification permission is missing', async () => {
    setNow('2026-03-04T10:00:00');
    permission.mockResolvedValue(false);

    await runService();

    expect(schedule).not.toHaveBeenCalled();
  });

  it('schedules 9 PM today when no reflection exists yet', async () => {
    setNow('2026-03-04T10:00:00');

    await runService();

    expect(schedule).toHaveBeenCalledTimes(1);
    const [, , when] = schedule.mock.calls[0];
    expect(when.toISODate()).toBe('2026-03-04');
    expect(when.hour).toBe(21);
  });

  it('schedules 9 PM tomorrow when it is already past 9 PM', async () => {
    setNow('2026-03-04T22:00:00');

    await runService();

    expect(schedule).toHaveBeenCalledTimes(1);
    const [, , when] = schedule.mock.calls[0];
    expect(when.toISODate()).toBe('2026-03-05');
    expect(when.hour).toBe(21);
  });

  it('does not schedule when today already has a reflection', async () => {
    setNow('2026-03-04T10:00:00');
    getAllReflections.mockResolvedValue({
      success: true,
      reflections: [{ id: 1, date: '2026-03-04', content: 'done', created_at: '' }],
    });

    await runService();

    expect(schedule).not.toHaveBeenCalled();
  });

  it('cancels the pending reminder once today is logged', async () => {
    setNow('2026-03-04T10:00:00');
    getAllReflections.mockResolvedValue({
      success: true,
      reflections: [{ id: 1, date: '2026-03-04', content: 'done', created_at: '' }],
    });
    notifeeMock.getTriggerNotificationIds.mockResolvedValue(['reminder-a']);

    await runService();

    expect(notifeeMock.cancelTriggerNotification).toHaveBeenCalledWith(
      'daily_reflection_reminder'
    );
  });

  it('does not duplicate a reminder that is already scheduled nearby', async () => {
    setNow('2026-03-04T10:00:00');
    const tonight = DateTime.fromISO('2026-03-04T21:00:00', { zone: IST });
    notifeeMock.getTriggerNotifications.mockResolvedValue([
      {
        notification: { id: 'daily_reflection_reminder' },
        trigger: { type: 1, timestamp: tonight.toMillis() },
      },
    ]);

    await runService();

    expect(schedule).not.toHaveBeenCalled();
  });

  it('still schedules when an unrelated notification exists at noon', async () => {
    setNow('2026-03-04T10:00:00');
    const noon = DateTime.fromISO('2026-03-04T12:00:00', { zone: IST });
    notifeeMock.getTriggerNotifications.mockResolvedValue([
      {
        notification: { id: 'task-42' },
        trigger: { type: 1, timestamp: noon.toMillis() },
      },
    ]);

    await runService();

    expect(schedule).toHaveBeenCalledTimes(1);
  });

  it('does not cancel unrelated task reminders', async () => {
    setNow('2026-03-04T10:00:00');
    getAllReflections.mockResolvedValue({
      success: true,
      reflections: [{ id: 1, date: '2026-03-04', content: 'done', created_at: '' }],
    });
    notifeeMock.getTriggerNotificationIds.mockResolvedValue(['task-42', 'reflection']);

    await runService();

    expect(notifeeMock.cancelTriggerNotification).toHaveBeenCalledWith(
      'daily_reflection_reminder'
    );
    expect(notifeeMock.cancelTriggerNotification).not.toHaveBeenCalledWith('task-42');
  });
});
