import { DateTime } from 'luxon';
import TodayWidget from '@/widgets/TodayWidget';
import { db } from './database';
import { translate } from './i18n';
import { useLanguageStore } from '@/app/store/languageStore';

/**
 * Push today's tasks and habit check-ins into the home-screen widget.
 * The widget runtime cannot read SQLite itself, so the app sends a snapshot.
 */
export const updateTodayWidget = async (): Promise<void> => {
  try {
    const data = await db.exportAll();
    const today = DateTime.now().toISODate();
    const endOfToday = DateTime.now().endOf('day');

    const tasks = data.tasks
      .filter(task => {
        if (task.status === 'done') return false;
        if (!task.due_date) return true;
        const due = DateTime.fromISO(task.due_date);
        return due.isValid && due <= endOfToday;
      })
      .slice(0, 4)
      .map(task => ({ title: task.title, done: false }));

    const habits = data.habits
      .filter(habit => !habit.archived)
      .slice(0, 4)
      .map(habit => ({
        title: habit.title,
        done: today ? Boolean(habit.completions?.[today]) : false,
      }));

    TodayWidget.updateSnapshot({
      updatedAt: DateTime.now().toFormat('h:mm a'),
      tasks,
      habits,
      labels: {
        noTasks: translate(useLanguageStore.getState().language, 'widget.noTasks'),
        openToAdd: translate(useLanguageStore.getState().language, 'widget.openToAdd'),
        quickAdd: translate(useLanguageStore.getState().language, 'widget.quickAdd'),
      },
    });
  } catch (error) {
    console.warn('Unable to update the home-screen widget:', error);
  }
};
