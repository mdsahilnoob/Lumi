import { DateTime } from 'luxon';

export type ReschedulePreset = 'tonight' | 'tomorrow' | 'nextWeek';

export const rescheduleTarget = (
  preset: ReschedulePreset,
  now: DateTime = DateTime.now()
): DateTime => {
  if (preset === 'tonight') {
    let target = now.set({ hour: 21, minute: 0, second: 0, millisecond: 0 });
    if (target <= now) target = target.plus({ days: 1 });
    return target;
  }

  if (preset === 'tomorrow') {
    return now.plus({ days: 1 }).set({ hour: 9, minute: 0, second: 0, millisecond: 0 });
  }

  return now.plus({ days: 7 }).set({ hour: 9, minute: 0, second: 0, millisecond: 0 });
};
