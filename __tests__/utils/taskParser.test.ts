import { DateTime } from 'luxon';
import { parseTaskInput, parseRecurringInput } from '@/utils/taskParser';

const IST = 'Asia/Kolkata';

/** Wednesday, 4 March 2026, 10:00 IST */
const FROZEN_NOW = DateTime.fromISO('2026-03-04T10:00:00', { zone: IST });

const freezeAt = (iso: string) => {
  jest.setSystemTime(DateTime.fromISO(iso, { zone: IST }).toJSDate());
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(FROZEN_NOW.toJSDate());
});

afterEach(() => {
  jest.useRealTimers();
});

describe('parseTaskInput', () => {
  it('fills in a 9 PM IST reminder when the user gives no date', () => {
    const result = parseTaskInput('Buy milk');

    expect(result.title).toBe('Buy milk');
    expect(result.status).toBe('todo');
    expect(result.created_at).toBeTruthy();

    const due = DateTime.fromISO(result.due_date!).setZone(IST);
    expect(due.toISODate()).toBe('2026-03-04');
    expect(due.hour).toBe(21);
    expect(due.minute).toBe(0);
    expect(result.reminder_date).toBe(result.due_date);
  });

  it('rolls the default reminder to tomorrow when it is already past 9 PM', () => {
    freezeAt('2026-03-04T22:00:00');

    const result = parseTaskInput('Buy milk');
    const due = DateTime.fromISO(result.due_date!).setZone(IST);

    expect(due.toISODate()).toBe('2026-03-05');
    expect(due.hour).toBe(21);
  });

  it('removes the parsed date phrase from the title', () => {
    const result = parseTaskInput('Call mom tomorrow at 5pm');

    expect(result.title).toBe('Call mom');

    // chrono parses "5pm" in the device zone, then the parser converts the
    // instant to IST. The absolute instant must still be 17:00 local.
    const due = new Date(result.due_date!);
    expect(due.getHours()).toBe(17);
    expect(due.getMinutes()).toBe(0);
  });

  it('trims a leading preposition left behind after removing the date', () => {
    const result = parseTaskInput('at 6pm buy groceries');

    expect(result.title).toBe('buy groceries');
  });

  it('keeps a title that has no parseable date untouched', () => {
    const result = parseTaskInput('   Water the plants   ');

    expect(result.title).toBe('Water the plants');
  });

  it('always stores status "todo" and a valid ISO created_at', () => {
    const result = parseTaskInput('Read a chapter');

    expect(result.status).toBe('todo');
    expect(Number.isNaN(Date.parse(result.created_at))).toBe(false);
  });

  it('extracts inline #tags and removes them from the title', () => {
    const result = parseTaskInput('Call mom tomorrow at 5pm #family #urgent');

    expect(result.title).toBe('Call mom');
    expect(result.tags).toEqual(['family', 'urgent']);
  });

  it('omits tags when the input has none', () => {
    expect(parseTaskInput('Buy milk').tags).toBeUndefined();
  });
});

describe('parseRecurringInput', () => {
  it('returns null when the text contains no recurrence', () => {
    expect(parseRecurringInput('Buy milk tomorrow at 6pm')).toBeNull();
    expect(parseRecurringInput('')).toBeNull();
  });

  it('parses a daily reminder', () => {
    const result = parseRecurringInput('Take meds every day at 9pm');

    expect(result).not.toBeNull();
    expect(result!.rule_type).toBe('every_n_days');
    expect(result!.interval).toBe(1);
    expect(result!.time_hour).toBe(21);
    expect(result!.time_minute).toBe(0);
    expect(result!.active).toBe(true);
    expect(result!.title).toContain('meds');
    expect(DateTime.fromISO(result!.next_occurrence).setZone(IST).hour).toBe(21);
  });

  it('parses "every N days" with the requested interval', () => {
    const result = parseRecurringInput('Water plants every 3 days at 8am');

    expect(result).not.toBeNull();
    expect(result!.rule_type).toBe('every_n_days');
    expect(result!.interval).toBe(3);
    expect(result!.time_hour).toBe(8);
  });

  it('parses a weekly reminder on a named weekday', () => {
    const result = parseRecurringInput('Call mom every monday at 7pm');

    expect(result).not.toBeNull();
    expect(result!.rule_type).toBe('weekly');
    expect(result!.day_of_week).toBe(1); // Luxon: Monday === 1
    expect(result!.time_hour).toBe(19);

    const next = DateTime.fromISO(result!.next_occurrence).setZone(IST);
    expect(next.weekday).toBe(1);
    expect(next > FROZEN_NOW).toBe(true);
  });

  it('parses a monthly reminder on a day of the month', () => {
    const result = parseRecurringInput('Pay rent every month on the 5th at 9am');

    expect(result).not.toBeNull();
    expect(result!.rule_type).toBe('monthly');
    expect(result!.day_of_month).toBe(5);
    expect(result!.time_hour).toBe(9);

    const next = DateTime.fromISO(result!.next_occurrence).setZone(IST);
    expect(next.day).toBe(5);
    expect(next > FROZEN_NOW).toBe(true);
  });

  it('defaults to 9 AM when no time is supplied', () => {
    const result = parseRecurringInput('Journal every day');

    expect(result).not.toBeNull();
    expect(result!.time_hour).toBe(9);
    expect(result!.time_minute).toBe(0);
  });

  it('supports midnight (12 AM) as a reminder time', () => {
    const result = parseRecurringInput('Meditate every day at 12am');

    expect(result).not.toBeNull();
    expect(result!.time_hour).toBe(0);
  });
});
