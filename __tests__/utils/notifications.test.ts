/**
 * Notification scheduling and recurrence maths.
 *
 * NOTE: `tools.ts` reads the *device* clock and writes IST wall-clock fields
 * into a local `Date`, so timestamp assertions only make sense when the test
 * runner itself is in IST. They are skipped elsewhere instead of producing
 * false failures on CI.
 */

jest.mock('@/app/store/habitStore', () => ({
  useHabitStore: { getState: jest.fn() },
  PASTEL_COLORS: [],
}));

import { DateTime } from 'luxon';
import notifee from '@notifee/react-native';
import {
  computeNextOccurrence,
  scheduleNotification,
  checkNotificationPermission,
  requestNotificationPermissionIfNeeded,
} from '@/utils/tools';

const IST = 'Asia/Kolkata';
const isIstRuntime = new Date().getTimezoneOffset() === -330;
const itIst = isIstRuntime ? it : it.skip;
const failingIst = isIstRuntime ? test.failing : test.skip;

const notifeeMock = notifee as unknown as {
  createTriggerNotification: jest.Mock;
  createChannel: jest.Mock;
  getNotificationSettings: jest.Mock;
  requestPermission: jest.Mock;
};

const base = () => DateTime.fromISO('2026-03-04T10:00:00', { zone: IST });

const rule = (overrides: Record<string, any> = {}) => ({
  rule_type: 'every_n_days' as const,
  interval: 1,
  day_of_week: null,
  day_of_month: null,
  time_hour: 9,
  time_minute: 30,
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  notifeeMock.getNotificationSettings.mockResolvedValue({ authorizationStatus: 1 });
  notifeeMock.requestPermission.mockResolvedValue({ authorizationStatus: 1 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('computeNextOccurrence', () => {
  it('adds the interval for every_n_days rules', () => {
    const next = computeNextOccurrence(rule({ interval: 3 }), base());

    expect(next.toISO()).toBe('2026-03-07T09:30:00.000+05:30');
  });

  it('treats a missing or invalid interval as one day', () => {
    const next = computeNextOccurrence(rule({ interval: 0 }), base());

    expect(next.toISO()).toBe('2026-03-05T09:30:00.000+05:30');
  });

  it('moves to the next matching weekday (same weekday → +7 days)', () => {
    // 4 March 2026 is a Wednesday (Luxon weekday 3).
    const next = computeNextOccurrence(
      rule({ rule_type: 'weekly', day_of_week: 3, interval: null }),
      base()
    );

    expect(next.weekday).toBe(3);
    expect(next.toISODate()).toBe('2026-03-11');
    expect(next.hour).toBe(9);
  });

  it('moves forward to a later weekday in the same week', () => {
    const next = computeNextOccurrence(
      rule({ rule_type: 'weekly', day_of_week: 5, interval: null }),
      base()
    );

    expect(next.weekday).toBe(5);
    expect(next.toISODate()).toBe('2026-03-06');
  });

  it('falls back to the base weekday when day_of_week is absent', () => {
    const next = computeNextOccurrence(
      rule({ rule_type: 'weekly', day_of_week: null, interval: null }),
      base()
    );

    expect(next.weekday).toBe(3);
    expect(next.toISODate()).toBe('2026-03-11');
  });

  it('uses day_of_month for monthly rules', () => {
    const next = computeNextOccurrence(
      rule({ rule_type: 'monthly', day_of_month: 15, interval: null }),
      base()
    );

    expect(next.toISODate()).toBe('2026-04-15');
    expect(next.hour).toBe(9);
    expect(next.minute).toBe(30);
  });

  it('always produces a valid date for month-end rules', () => {
    const next = computeNextOccurrence(
      rule({ rule_type: 'monthly', day_of_month: 31, interval: null }),
      base()
    );

    expect(next.isValid).toBe(true);
    expect(next.day).toBeLessThanOrEqual(28);
  });

  it('defaults to tomorrow for unknown rule types', () => {
    const next = computeNextOccurrence(
      rule({ rule_type: 'fortnightly' as any, interval: null }),
      base()
    );

    expect(next.toISODate()).toBe('2026-03-05');
  });
});

describe('scheduleNotification', () => {
  const target = () => DateTime.fromISO('2026-03-10T09:00:00', { zone: IST });

  itIst('schedules a timestamp trigger on the requested minute', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-03-04T10:00:00+05:30'));

    const id = await scheduleNotification('Drink water', null, target());

    expect(id).toBe('notification-id');
    expect(notifeeMock.createTriggerNotification).toHaveBeenCalledTimes(1);

    const [notification, trigger] = notifeeMock.createTriggerNotification.mock.calls[0];
    expect(notification).toEqual(
      expect.objectContaining({
        title: 'Drink water',
        body: '',
        android: expect.objectContaining({ channelId: 'reminder' }),
      })
    );
    expect(trigger).toEqual({
      type: 1,
      timestamp: target().toMillis(),
      alarmManager: { allowWhileIdle: true },
    });
  });

  itIst('uses a timestamp-based notification id', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-03-04T10:00:00+05:30'));

    await scheduleNotification('Title', 'Body', target());

    const [notification] = notifeeMock.createTriggerNotification.mock.calls[0];
    expect(notification.id).toBe(String(Date.now()));
  });

  // KNOWN DEFECT: tools.ts:882-888 sets the day/month separately, so a target
  // day that does not exist in the current month rolls over. Remove `.failing`
  // once scheduling uses `scheduledTime.toMillis()` directly.
  failingIst('keeps a 31st-of-the-month reminder in March when scheduled in February', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-02-10T10:00:00+05:30'));
    const march31 = DateTime.fromISO('2026-03-31T09:00:00', { zone: IST });

    await scheduleNotification('Month end', null, march31);

    const [, trigger] = notifeeMock.createTriggerNotification.mock.calls[0];
    expect(trigger.timestamp).toBe(march31.toMillis());
  });
});

describe('permissions', () => {
  it('reports granted when the OS authorization status is 1', async () => {
    await expect(checkNotificationPermission()).resolves.toBe(true);
  });

  it('reports denied for status 0', async () => {
    notifeeMock.getNotificationSettings.mockResolvedValue({ authorizationStatus: 0 });

    await expect(checkNotificationPermission()).resolves.toBe(false);
  });

  it('does not re-prompt when permission already exists', async () => {
    const granted = await requestNotificationPermissionIfNeeded();

    expect(granted).toBe(true);
    expect(notifeeMock.requestPermission).not.toHaveBeenCalled();
  });

  it('creates the reminder channel after a fresh grant', async () => {
    notifeeMock.getNotificationSettings.mockResolvedValue({ authorizationStatus: 0 });

    const granted = await requestNotificationPermissionIfNeeded();

    expect(granted).toBe(true);
    expect(notifeeMock.requestPermission).toHaveBeenCalledTimes(1);
    expect(notifeeMock.createChannel).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'reminder' })
    );
  });

  it('returns false when the user declines', async () => {
    notifeeMock.getNotificationSettings.mockResolvedValue({ authorizationStatus: 0 });
    notifeeMock.requestPermission.mockResolvedValue({ authorizationStatus: 0 });

    await expect(requestNotificationPermissionIfNeeded()).resolves.toBe(false);
  });
});
