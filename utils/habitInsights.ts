import { DateTime } from 'luxon';

/** Days left in the Monday–Sunday week, including today. */
export const daysLeftInWeek = (now: DateTime = DateTime.now()): number =>
  Math.max(1, 7 - now.weekday + 1);

export const isHabitAtRisk = (
  completed: number,
  goal: number,
  now: DateTime = DateTime.now()
): boolean => {
  if (completed >= goal) return false;
  return goal - completed > daysLeftInWeek(now);
};
