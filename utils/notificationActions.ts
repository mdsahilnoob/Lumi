import notifee from '@notifee/react-native';
import { DateTime } from 'luxon';
import { db } from './database';
import { scheduleNotification } from './tools';
import { updateTodayWidget } from './widgetData';

/**
 * Handle the "Done" / "Snooze 10 min" buttons on a task reminder.
 * Notification ids are `task-<id>` (see utils/tools.ts).
 */
export const handleNotificationAction = async (
  actionId?: string,
  notificationId?: string
): Promise<boolean> => {
  if (!actionId || !notificationId) return false;

  const match = /^task-(\d+)$/.exec(notificationId);
  if (!match) return false;

  const taskId = Number(match[1]);
  const tasks = await db.getAllTasks();
  const task = tasks.find(item => item.id === taskId);
  if (!task) return false;

  if (actionId === 'done') {
    await db.updateTask(taskId, { status: 'done' });
    await notifee.cancelTriggerNotification(notificationId);
    await updateTodayWidget();
    return true;
  }

  if (actionId === 'snooze') {
    await notifee.cancelTriggerNotification(notificationId);
    const snoozedUntil = DateTime.now().plus({ minutes: 10 });
    await db.updateTask(taskId, { reminder_date: snoozedUntil.toISO() });
    await scheduleNotification(
      task.title,
      task.description ?? null,
      snoozedUntil,
      notificationId
    );
    await updateTodayWidget();
    return true;
  }

  return false;
};
