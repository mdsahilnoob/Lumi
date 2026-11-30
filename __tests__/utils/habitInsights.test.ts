import { DateTime } from 'luxon';
import { daysLeftInWeek, isHabitAtRisk } from '@/utils/habitInsights';

const at = (iso: string) => DateTime.fromISO(iso, { zone: 'Asia/Kolkata' });

describe('habit insights', () => {
  it('counts the remaining days including today', () => {
    expect(daysLeftInWeek(at('2026-03-02T10:00:00'))).toBe(7); // Monday
    expect(daysLeftInWeek(at('2026-03-04T10:00:00'))).toBe(5); // Wednesday
    expect(daysLeftInWeek(at('2026-03-08T10:00:00'))).toBe(1); // Sunday
  });

  it('flags a goal as at risk when the remaining work exceeds the days left', () => {
    const wednesday = at('2026-03-04T10:00:00');

    expect(isHabitAtRisk(1, 5, wednesday)).toBe(false); // 4 remaining, 5 days
    expect(isHabitAtRisk(0, 6, wednesday)).toBe(true); // 6 remaining, 5 days
    expect(isHabitAtRisk(5, 5, wednesday)).toBe(false);
  });

  it('uses the last day of the week as the tightest deadline', () => {
    const sunday = at('2026-03-08T10:00:00');

    expect(isHabitAtRisk(1, 3, sunday)).toBe(true);
    expect(isHabitAtRisk(2, 3, sunday)).toBe(false);
  });
});
