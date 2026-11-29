import { formatDate } from '@/utils/commons';

const IST = 'Asia/Kolkata';

const istIso = (iso: string) => new Date(`${iso}+05:30`).toISOString();

beforeEach(() => {
  jest.useFakeTimers();
  // Wednesday, 4 March 2026, 10:00 IST
  jest.setSystemTime(new Date('2026-03-04T10:00:00+05:30'));
});

afterEach(() => {
  jest.useRealTimers();
});

describe('formatDate', () => {
  it('returns undefined for an empty value', () => {
    expect(formatDate('')).toBeUndefined();
  });

  it('labels a date later today as "Today at …" in IST', () => {
    expect(formatDate(istIso('2026-03-04T09:00:00'))).toBe('Today at 9:00 AM');
  });

  it('labels the next calendar day as "Tomorrow at …"', () => {
    expect(formatDate(istIso('2026-03-05T09:00:00'))).toBe('Tomorrow at 9:00 AM');
  });

  it('shows a short month/day plus time for other dates', () => {
    expect(formatDate(istIso('2026-03-10T09:00:00'))).toBe('Mar 10, 9:00 AM');
  });

  it('renders 12-hour times with a leading zero on the minutes', () => {
    expect(formatDate(istIso('2026-03-10T16:05:00'))).toBe('Mar 10, 4:05 PM');
  });

  it('renders midnight as 12:00 AM, not 0:00 AM', () => {
    expect(formatDate(istIso('2026-03-10T00:00:00'))).toBe('Mar 10, 12:00 AM');
  });

  it('renders noon as 12:00 PM', () => {
    expect(formatDate(istIso('2026-03-10T12:00:00'))).toBe('Mar 10, 12:00 PM');
  });
});
