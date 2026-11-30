import { DateTime } from 'luxon';
import { rescheduleTarget } from '@/utils/taskReschedule';

const at = (iso: string) => DateTime.fromISO(iso, { zone: 'Asia/Kolkata' });

describe('rescheduleTarget', () => {
  it('uses 9 PM tonight when it is still ahead', () => {
    const target = rescheduleTarget('tonight', at('2026-03-04T10:00:00'));
    expect(target.toISO()).toBe(at('2026-03-04T21:00:00').toISO());
  });

  it('rolls tonight to tomorrow after 9 PM', () => {
    const target = rescheduleTarget('tonight', at('2026-03-04T21:30:00'));
    expect(target.toISO()).toBe(at('2026-03-05T21:00:00').toISO());
  });

  it('uses tomorrow and next-week mornings at 9 AM', () => {
    const now = at('2026-03-04T10:00:00');
    expect(rescheduleTarget('tomorrow', now).toISO()).toBe(
      at('2026-03-05T09:00:00').toISO()
    );
    expect(rescheduleTarget('nextWeek', now).toISO()).toBe(
      at('2026-03-11T09:00:00').toISO()
    );
  });
});
