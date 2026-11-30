import notifee, {
  AndroidImportance,
  TimestampTrigger,
  TriggerType,
  AndroidColor,
} from '@notifee/react-native';
import { db } from '@/utils/database';
import type { Task, Memory, Habit, RecurringReminder } from '@/utils/database';
import { DateTime } from 'luxon';
import { checkUsagePermission, getLastDayUsageStats } from '@/utils/usageStats';
import { useHabitStore } from '@/app/store/habitStore';
// const API_BASE_URL = 'http://10.161.88.145:3001/api';
const API_BASE_URL = 'https://lumi-server-iixq.onrender.com/api';

/** Stable notification ids so one reminder can be cancelled without touching the others. */
export const taskNotificationId = (id: number | string) => `task-${id}`;
export const recurringNotificationId = (id: number | string) => `recurring-${id}`;

const clientToolsSchema = [
  {
    type: 'function',
    name: 'getAllTasks',
    description: 'Gets all tasks from the local database.',
  },
  {
    type: 'function',
    name: 'getReminders',
    description: 'Gets all reminders from the local database.',
  },
  {
    type: 'function',
    name: 'getAllRecurringReminders',
    description: 'Gets all recurring reminders from the local database.',
  },
  {
    type: 'function',
    name: 'addRecurringReminder',
    description: 'Adds a recurring reminder to the local database.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        rule_type: { type: 'string', enum: ['weekly', 'monthly', 'every_n_days'] },
        interval: { type: 'number' },
        day_of_week: { type: 'number' },
        day_of_month: { type: 'number' },
        time_hour: { type: 'number' },
        time_minute: { type: 'number' },
        next_occurrence: { type: 'string' },
        active: { type: 'boolean' },
      },
      required: ['title', 'rule_type', 'time_hour', 'time_minute', 'next_occurrence'],
    },
  },
  {
    type: 'function',
    name: 'updateRecurringReminder',
    description: 'Updates a recurring reminder.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        title: { type: 'string' },
        description: { type: 'string' },
        rule_type: { type: 'string', enum: ['weekly', 'monthly', 'every_n_days'] },
        interval: { type: 'number' },
        day_of_week: { type: 'number' },
        day_of_month: { type: 'number' },
        time_hour: { type: 'number' },
        time_minute: { type: 'number' },
        next_occurrence: { type: 'string' },
        active: { type: 'boolean' },
      },
      required: ['id'],
    },
  },
  {
    type: 'function',
    name: 'deleteRecurringReminder',
    description: 'Deletes a recurring reminder.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'number' },
      },
      required: ['id'],
    },
  },
  {
    type: 'function',
    name: 'addTask',
    description: 'Adds a task to the local database.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title of the task' },
        description: { type: 'string', description: 'Optional description of the task' },
        due_date: {
          type: 'string',
          description: 'Optional due date in ISO format',
        },
        reminder_date: {
          type: 'string',
          description: 'Optional reminder datetime in ISO format',
        },
        status: {
          type: 'string',
          enum: ['todo', 'done'],
          description: 'Status of the task',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional tags for the task',
        },
      },
      required: ['title'],
    },
  },
  {
    type: 'function',
    name: 'deleteTask',
    description: 'Deletes a task from the local database.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'ID of the task to delete' },
      },
      required: ['id'],
    },
  },
  {
    type: 'function',
    name: 'updateTask',
    description: 'Updates a task in the local database.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'ID of the task to update' },
        title: { type: 'string', description: 'Title of the task' },
        description: { type: 'string', description: 'Optional description of the task' },
        due_date: {
          type: 'string',
          description: 'Optional due date in ISO format',
        },
        reminder_date: {
          type: 'string',
          description: 'Optional reminder datetime in ISO format',
        },
        status: {
          type: 'string',
          enum: ['todo', 'done'],
          description: 'Status of the task',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional tags for the task',
        },
      },
      required: ['id'],
    },
  },
  {
    type: 'function',
    name: 'addMemory',
    description: 'Adds a memory to the weaviate database.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title of the memory' },
        content: { type: 'string', description: 'Content of the memory' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of tags for the memory. Should always only contain 1 tag.',
        },
      },
      required: ['title', 'content', 'tags'],
    },
  },
  {
    type: 'function',
    name: 'deleteMemory',
    description: 'Deletes a memory from the weaviate database.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'ID of the memory to delete' },
      },
      required: ['id'],
    },
  },
  {
    type: 'function',
    name: 'getAllMemories',
    description: 'Gets all memories from the weaviate database.',
  },
  {
    type: 'function',
    name: 'updateMemory',
    description: 'Updates a memory in the weaviate database.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'ID of the memory to update' },
        title: { type: 'string', description: 'Title of the memory' },
        content: { type: 'string', description: 'Content of the memory' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of tags for the memory',
        },
      },
      required: ['id'],
    },
  },
  {
    type: 'function',
    name: 'searchMemories',
    description: 'Searches memories in the weaviate database.',
    parameters: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Query to search for memories' },
      },
      required: ['q'],
    },
  },
  {
    type: 'function',
    name: 'getUsageStats',
    description: 'Gets the usage stats of different apps on the device.',
    parameters: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    type: 'function',
    name: 'addHabit',
    description: 'Adds a new habit to track.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title of the habit' },
        color: {
          type: 'string',
          description:
            'Optional hex color code for the habit. If not provided, a random pastel color will be assigned.',
        },
        goal_per_week: {
          type: 'number',
          description: 'Optional weekly target (1-7). Defaults to 7.',
        },
      },
      required: ['title'],
    },
  },
  {
    type: 'function',
    name: 'deleteHabit',
    description: 'Deletes a habit.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'ID of the habit to delete' },
      },
      required: ['id'],
    },
  },
  {
    type: 'function',
    name: 'updateHabit',
    description: "Updates a habit's properties.",
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'ID of the habit to update' },
        title: { type: 'string', description: 'New title for the habit' },
        color: { type: 'string', description: 'New hex color code for the habit' },
        archived: { type: 'boolean', description: 'Whether the habit is archived' },
        position: { type: 'number', description: 'Position/order of the habit' },
        goal_per_week: {
          type: 'number',
          description: 'Weekly target (1-7)',
        },
      },
      required: ['id'],
    },
  },
  {
    type: 'function',
    name: 'getArchivedHabits',
    description: 'Gets all archived habits.',
  },
  {
    type: 'function',
    name: 'getAllHabits',
    description: 'Gets all habits.',
  },
  {
    type: 'function',
    name: 'getAllReflections',
    description: 'Gets all reflections from the database.',
  },
  {
    type: 'function',
    name: 'addReflection',
    description: 'Adds a new reflection.',
    parameters: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Date of the reflection in ISO format' },
        content: { type: 'string', description: 'Content of the reflection' },
      },
      required: ['date', 'content'],
    },
  },
  {
    type: 'function',
    name: 'updateReflection',
    description: 'Updates a reflection.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'ID of the reflection to update' },
        date: { type: 'string', description: 'New date for the reflection' },
        content: { type: 'string', description: 'New content for the reflection' },
      },
      required: ['id'],
    },
  },
  {
    type: 'function',
    name: 'deleteReflection',
    description: 'Deletes a reflection.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'ID of the reflection to delete' },
      },
      required: ['id'],
    },
  },
];

const clientTools = {
  getAllTasks: async () => {
    try {
      const tasks = await db.getAllTasks();
      // Show ALL uncompleted tasks (regardless of date)
      // Only hide completed tasks from yesterday or before
      const today = DateTime.now().startOf('day');

      const filteredTasks = tasks.filter(task => {
        // Always show uncompleted tasks
        if (task.status !== 'done') {
          return true;
        }

        // For completed tasks, hide them if they have no due_date or reminder_date
        if (!task.due_date && !task.reminder_date) {
          return false;
        }

        // Check the task date (use due_date if available, otherwise reminder_date)
        const taskDateStr = task.due_date || task.reminder_date;
        if (!taskDateStr) return false;

        const taskDate = DateTime.fromISO(taskDateStr).startOf('day');

        // Show completed tasks only if they're from today or future
        return taskDate >= today;
      });

      return { success: true, tasks: filteredTasks };
    } catch (error) {
      console.error('Error fetching tasks:', error);
      return { success: false, error: 'Failed to fetch tasks.' };
    }
  },
  getReminders: async () => {
    const tasks = await db.getAllTasks();
    // filter out past reminders
    const reminders = tasks.filter(
      task =>
        task.reminder_date &&
        DateTime.fromISO(task.reminder_date).diffNow().toMillis() > 0
    );
    return { success: true, reminders };
  },
  getAllRecurringReminders: async () => {
    try {
      const reminders = await db.getAllRecurringReminders();
      const now = DateTime.now();

      // Ensure next_occurrence is always in the future
      const updatedReminders = await Promise.all(
        reminders.map(async (reminder) => {
          try {
            if (!reminder.next_occurrence) return reminder;
            let next = DateTime.fromISO(reminder.next_occurrence);
            if (!next.isValid) return reminder;

            // Advance until in the future with a safety cap
            let safety = 0;
            while (next <= now && safety < 400) {
              if (reminder.rule_type === 'weekly') {
                next = next.plus({ weeks: 1 });
              } else if (reminder.rule_type === 'monthly') {
                next = next.plus({ months: 1 });
              } else {
                next = next.plus({ days: Math.max(1, reminder.interval || 1) });
              }
              safety++;
            }

            if (next.toISO() !== reminder.next_occurrence) {
              await db.updateRecurringReminder(reminder.id!, { next_occurrence: next.toISO() || reminder.next_occurrence });
              // Schedule next notification
              await scheduleNotification(
                reminder.title,
                reminder.description || null,
                next,
                recurringNotificationId(reminder.id!)
              );
              return { ...reminder, next_occurrence: next.toISO() || reminder.next_occurrence };
            }
            return reminder;
          } catch {
            return reminder;
          }
        })
      );

      return { success: true, reminders: updatedReminders };
    } catch (error) {
      console.error('Error fetching recurring reminders:', error);
      return { success: false, error: 'Failed to fetch recurring reminders.' };
    }
  },
  addTask: async (taskData: Omit<Task, 'id'>) => {
    try {
      let scheduledAt: DateTime | null = null;

      if (taskData.reminder_date) {
        // Check notification permission before scheduling
        const hasPermission = await requestNotificationPermissionIfNeeded();
        if (!hasPermission) {
          return {
            success: false,
            error:
              'Notification permission required for task reminders. Please enable notifications in your device settings.',
          };
        }

        const now = DateTime.now();
        let reminder = DateTime.fromISO(taskData.reminder_date);

        if (!reminder.isValid) {
          reminder = now.plus({ hours: 1 });
        }

        // A reminder in the past would fire immediately. Move it to 9 PM
        // (today if still ahead, otherwise tomorrow) and store that time.
        if (reminder <= now) {
          reminder = now.set({ hour: 21, minute: 0, second: 0, millisecond: 0 });
          if (reminder <= now) {
            reminder = reminder.plus({ days: 1 });
          }
          taskData.reminder_date = reminder.toISO();
        }

        scheduledAt = reminder;
      }

      const task = await db.addTask(taskData);

      if (scheduledAt && task?.id) {
        await scheduleNotification(
          task.title,
          task.description ?? null,
          scheduledAt,
          taskNotificationId(task.id)
        );
      }
      return { success: true, task };
    } catch (error) {
      console.error('Error adding task:', error);
      return { success: false, error: 'Failed to add task.' };
    }
  },
  addRecurringReminder: async (
    reminderData: Omit<RecurringReminder, 'id' | 'created_at'>
  ) => {
    try {
      const hasPermission = await requestNotificationPermissionIfNeeded();
      if (!hasPermission) {
        return {
          success: false,
          error:
            'Notification permission required for recurring reminders. Please enable notifications in your device settings.',
        };
      }
      // Normalize next occurrence to future
      let nextDt = DateTime.fromISO(reminderData.next_occurrence);
      if (!nextDt.isValid || nextDt <= DateTime.now()) {
        nextDt = DateTime.now().set({
          hour: reminderData.time_hour,
          minute: reminderData.time_minute,
          second: 0,
          millisecond: 0,
        });

        let safety = 0;
        while (nextDt <= DateTime.now() && safety < 400) {
          if (reminderData.rule_type === 'weekly') {
            nextDt = nextDt.plus({ weeks: 1 });
          } else if (reminderData.rule_type === 'monthly') {
            nextDt = nextDt.plus({ months: 1 });
          } else {
            nextDt = nextDt.plus({ days: Math.max(1, reminderData.interval || 1) });
          }
          safety++;
        }
      }

      const created = await db.addRecurringReminder({
        ...reminderData,
        next_occurrence: nextDt.toISO() || reminderData.next_occurrence,
      });
      await scheduleNotification(
        created.title,
        created.description || null,
        DateTime.fromISO(created.next_occurrence),
        recurringNotificationId(created.id!)
      );
      return { success: true, reminder: created };
    } catch (error) {
      console.error('Error adding recurring reminder:', error);
      return { success: false, error: 'Failed to add recurring reminder.' };
    }
  },

  deleteTask: async ({ id }: { id: number }) => {
    try {
      // Cancel only this task's notification, then delete the row.
      await notifee.cancelTriggerNotification(taskNotificationId(id));
      await db.deleteTask(id);
      return { success: true };
    } catch (error) {
      console.error('Error deleting task:', error);
      return { success: false, error: 'Failed to delete task.' };
    }
  },

  clearCompletedTasks: async () => {
    try {
      const count = await db.deleteCompletedTasks();
      return { success: true, count };
    } catch (error) {
      console.error('Error clearing completed tasks:', error);
      return { success: false, error: 'Failed to clear completed tasks.' };
    }
  },

  duplicateTask: async ({ id }: { id: number }) => {
    try {
      const tasks = await db.getAllTasks();
      const task = tasks.find(item => item.id === id);
      if (!task) {
        return { success: false, error: 'Task not found.' };
      }
      const { id: _id, created_at: _createdAt, ...rest } = task;
      const copy = await db.addTask({
        ...rest,
        title: `${task.title} (copy)`,
        status: 'todo',
        completed_at: null,
        reminder_date: null,
        pinned: false,
      });
      return { success: true, task: copy };
    } catch (error) {
      console.error('Error duplicating task:', error);
      return { success: false, error: 'Failed to duplicate task.' };
    }
  },

  updateTask: async ({ id, ...updates }: { id: number } & Partial<Omit<Task, 'id'>>) => {
    try {
      // Get the current task to check for notification changes
      const tasks = await db.getAllTasks();
      const task = tasks.find(t => t.id === id);

      // Handle notification updates
      if (updates.reminder_date !== undefined) {
        // Cancel only this task's notification, not every pending reminder.
        await notifee.cancelTriggerNotification(taskNotificationId(id));

        if (updates.reminder_date) {
          const reminderTime = DateTime.fromISO(updates.reminder_date);
          if (reminderTime.isValid) {
            await scheduleNotification(
              updates.title || task?.title || '',
              updates.description ?? task?.description ?? null,
              reminderTime,
              taskNotificationId(id)
            );
          }
        }
      }

      // Cancel notifications when task is marked as completed
      if (updates.status === 'done' && task?.reminder_date) {
        await notifee.cancelTriggerNotification(taskNotificationId(id));
      }

      // Re-schedule notification when task is marked as todo again (if it has a future reminder)
      if (updates.status === 'todo' && task?.reminder_date) {
        const reminderTime = DateTime.fromISO(task.reminder_date);
        // Only re-schedule if the reminder is in the future
        if (reminderTime > DateTime.now()) {
          await scheduleNotification(
            task.title,
            task.description || null,
            reminderTime,
            taskNotificationId(id)
          );
        }
      }

      await db.updateTask(id, updates);

      // Recurring tasks: completing an occurrence creates the next one and
      // keeps the completed row for history/streaks.
      if (updates.status === 'done' && task?.status !== 'done' && task?.recurrence) {
        const interval = Math.max(1, task.recurrence_interval ?? 1);
        const bump = (date: DateTime) => {
          if (task.recurrence === 'daily') return date.plus({ days: 1 });
          if (task.recurrence === 'weekly') return date.plus({ weeks: 1 });
          if (task.recurrence === 'monthly') return date.plus({ months: 1 });
          return date.plus({ days: interval });
        };

        let next: DateTime<boolean> = DateTime.fromISO(
          task.due_date || task.reminder_date || DateTime.now().toISO()
        );
        if (!next.isValid) next = DateTime.now();

        let safety = 0;
        while (next <= DateTime.now() && safety < 400) {
          next = bump(next);
          safety++;
        }

        const nextTask = await db.addTask({
          title: task.title,
          description: task.description ?? null,
          status: 'todo',
          due_date: next.toISO(),
          reminder_date: next.toISO(),
          completed_at: null,
          recurrence: task.recurrence,
          recurrence_interval: task.recurrence_interval ?? null,
          tags: task.tags ?? [],
          pinned: false,
        });

        if (nextTask?.id) {
          await scheduleNotification(
            nextTask.title,
            nextTask.description ?? null,
            next as DateTime,
            taskNotificationId(nextTask.id)
          );
        }
      }

      const updatedTasks = await db.getAllTasks();
      const updatedTask = updatedTasks.find(t => t.id === id);
      return { success: true, task: updatedTask };
    } catch (error) {
      console.error('Error updating task:', error);
      return { success: false, error: 'Failed to update task.' };
    }
  },
  updateRecurringReminder: async ({
    id,
    ...updates
  }: { id: number } & Partial<Omit<RecurringReminder, 'id'>>) => {
    try {
      // Cancel only this reminder's trigger.
      await notifee.cancelTriggerNotification(recurringNotificationId(id));
      await db.updateRecurringReminder(id, updates);
      const all = await db.getAllRecurringReminders();
      const reminder = all.find(r => r.id === id);
      if (reminder && reminder.active !== false) {
        const nextDt = DateTime.fromISO(reminder.next_occurrence);
        if (nextDt > DateTime.now()) {
          await scheduleNotification(
            reminder.title,
            reminder.description || null,
            nextDt,
            recurringNotificationId(id)
          );
        }
      }
      return { success: true, reminder };
    } catch (error) {
      console.error('Error updating recurring reminder:', error);
      return { success: false, error: 'Failed to update recurring reminder.' };
    }
  },

  getTaskHistory: async (days: number = 30) => {
    try {
      const tasks = await db.getTaskHistory(days);
      return { success: true, tasks };
    } catch (error) {
      console.error('Error getting task history:', error);
      return { success: false, error: 'Failed to get task history.' };
    }
  },

  addMemory: async ({
    title,
    content,
    tags,
  }: {
    title: string;
    content: string;
    tags: string[];
  }) => {
    try {
      const memory = await db.addMemory({
        title,
        content,
        date: new Date().toISOString(),
        tags,
      });
      return { success: true, id: memory.id };
    } catch (error) {
      console.error('Error adding memory:', error);
      return { success: false, error: 'Failed to add memory.' };
    }
  },

  deleteMemory: async ({ id }: { id: string }) => {
    try {
      await db.deleteMemory(Number(id));
      return { success: true };
    } catch (error) {
      console.error('Error deleting memory:', error);
      return { success: false, error: 'Failed to delete memory.' };
    }
  },

  duplicateMemory: async ({ id }: { id: number }) => {
    try {
      const memories = await db.getAllMemories();
      const memory = memories.find(item => item.id === id);
      if (!memory) {
        return { success: false, error: 'Note not found.' };
      }
      const copy = await db.addMemory({
        title: `${memory.title} (copy)`,
        content: memory.content,
        date: new Date().toISOString(),
        tags: memory.tags,
        pinned: false,
        archived: false,
      });
      return { success: true, id: copy.id };
    } catch (error) {
      console.error('Error duplicating note:', error);
      return { success: false, error: 'Failed to duplicate note.' };
    }
  },

  getAllMemories: async () => {
    try {
      const memories = await db.getAllMemories();
      return { success: true, memories, totalResults: memories.length };
    } catch (error) {
      console.error('Error fetching memories:', error);
      return { success: false, error: 'Failed to fetch memories.' };
    }
  },

  updateMemory: async ({
    id,
    title,
    content,
    tags,
  }: {
    id: string;
    title?: string;
    content?: string;
    tags?: string[];
  }) => {
    try {
      const updates: { title?: string; content?: string; tags?: string[] } = {};
      if (title !== undefined) updates.title = title;
      if (content !== undefined) updates.content = content;
      if (tags !== undefined) updates.tags = tags;

      if (Object.keys(updates).length > 0) {
        await db.updateMemory(Number(id), updates);
      }
      return { success: true };
    } catch (error) {
      console.error('Error updating memory:', error);
      return { success: false, error: 'Failed to update memory.' };
    }
  },

  searchMemories: async ({ q }: { q: string }) => {
    try {
      // For now, we'll do a simple title/content search in the local database
      // In the future, we can implement more sophisticated search if needed
      const allMemories = await db.getAllMemories();
      const searchTerm = q.toLowerCase();
      const memories = allMemories.filter(
        memory =>
          memory.title.toLowerCase().includes(searchTerm) ||
          memory.content.toLowerCase().includes(searchTerm) ||
          memory.tags.some(tag => tag.toLowerCase().includes(searchTerm))
      );
      return { success: true, memories, totalResults: memories.length };
    } catch (error) {
      console.error('Error searching memories:', error);
      return { success: false, error: 'Failed to search memories.' };
    }
  },
  getUsageStats: async () => {
    const permission = await checkUsagePermission(false); // Don't auto-prompt
    console.log('Permission:', permission);
    if (!permission) {
      console.log('No permission to get usage stats');
      return { success: false, error: 'No usage permission.' };
    }
    const appUsageStats = await getLastDayUsageStats();
    return { success: true, appUsageStats };
  },
  addHabit: async ({ title, color }: { title: string; color?: string }) => {
    try {
      const habit = await db.addHabit({
        title,
        completions: {},
        color: color || '#FFB3BA', // Default to first pastel color if none provided
        goal_per_week: 7,
      });
      return { success: true, id: habit.id };
    } catch (error) {
      console.error('Error adding habit:', error);
      return { success: false, error: 'Failed to add habit.' };
    }
  },

  deleteHabit: async ({ id }: { id: string }) => {
    try {
      await db.deleteHabit(Number(id));
      return { success: true };
    } catch (error) {
      console.error('Error deleting habit:', error);
      return { success: false, error: 'Failed to delete habit.' };
    }
  },

  updateHabit: async ({
    id,
    title,
    color,
    completions,
    archived,
    position,
    goal_per_week,
  }: {
    id: string;
    title?: string;
    color?: string;
    completions?: Record<string, boolean>;
    archived?: boolean;
    position?: number;
    goal_per_week?: number;
  }) => {
    try {
      await db.updateHabit(Number(id), {
        ...(title !== undefined && { title }),
        ...(color !== undefined && { color }),
        ...(completions !== undefined && { completions }),
        ...(archived !== undefined && { archived }),
        ...(position !== undefined && { position }),
        ...(goal_per_week !== undefined && { goal_per_week }),
      });
      return { success: true };
    } catch (error) {
      console.error('Error updating habit:', error);
      return { success: false, error: 'Failed to update habit.' };
    }
  },

  getAllHabits: async () => {
    try {
      const habits = await db.getAllHabits();
      return { success: true, habits };
    } catch (error) {
      console.error('Error fetching habits:', error);
      return { success: false, error: 'Failed to fetch habits.' };
    }
  },

  getArchivedHabits: async () => {
    try {
      const habits = await db.getArchivedHabits();
      return { success: true, habits };
    } catch (error) {
      console.error('Error fetching archived habits:', error);
      return { success: false, error: 'Failed to fetch archived habits.' };
    }
  },

  getAllReflections: async () => {
    try {
      const reflections = await db.getAllReflections();
      return { success: true, reflections };
    } catch (error) {
      console.error('Error fetching reflections:', error);
      return { success: false, error: 'Failed to fetch reflections.' };
    }
  },

  addReflection: async ({ date, content }: { date: string; content: string }) => {
    try {
      const reflection = await db.addReflection({ date, content });
      return { success: true, reflection };
    } catch (error) {
      console.error('Error adding reflection:', error);
      return { success: false, error: 'Failed to add reflection.' };
    }
  },

  updateReflection: async ({
    id,
    date,
    content,
  }: {
    id: number;
    date?: string;
    content?: string;
  }) => {
    try {
      await db.updateReflection(id, {
        ...(date && { date }),
        ...(content && { content }),
      });
      return { success: true };
    } catch (error) {
      console.error('Error updating reflection:', error);
      return { success: false, error: 'Failed to update reflection.' };
    }
  },

  deleteReflection: async ({ id }: { id: number }) => {
    try {
      await db.deleteReflection(id);
      return { success: true };
    } catch (error) {
      console.error('Error deleting reflection:', error);
      return { success: false, error: 'Failed to delete reflection.' };
    }
  },
  deleteRecurringReminder: async ({ id }: { id: number }) => {
    try {
      await notifee.cancelTriggerNotification(recurringNotificationId(id));
      await db.deleteRecurringReminder(id);
      return { success: true };
    } catch (error) {
      console.error('Error deleting recurring reminder:', error);
      return { success: false, error: 'Failed to delete recurring reminder.' };
    }
  },
};

export { clientTools, clientToolsSchema };

// Notification setup function
export const setupNotifications = async () => {
  try {
    // Request permissions using Notifee (works for both iOS and Android)
    const settings = await notifee.requestPermission();

    if (settings.authorizationStatus >= 1) {
      console.log('✅ Notification permissions granted');
      const channelId = await notifee.createChannel({
        id: 'reminder',
        name: 'Reminder Channel',
      });

      console.log('📅 Channel ID:', channelId);
    }
  } catch (error) {
    console.error('Error setting up notifications:', error);
    throw error;
  }
};

// Schedule a local notification using notifee
export const scheduleNotification = async (
  title: string,
  body: string | null,
  scheduledTime: DateTime,
  notificationId?: string
): Promise<string> => {
  try {
    // Use the absolute instant directly. The previous implementation rebuilt a
    // local Date field-by-field, which could roll over at month ends.
    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: scheduledTime.toMillis(),
      alarmManager: {
        allowWhileIdle: true,
      },
    };

    const id = notificationId ?? `one-off-${Date.now()}`;

    const createdId = await notifee.createTriggerNotification(
      {
        id,
        title,
        body: body || '',
        android: {
          channelId: 'reminder',
          smallIcon: 'ic_launcher',
          largeIcon: require('@/assets/images/icon.png'),
          color: '#007AFF',
          pressAction: {
            id: 'default',
          },
          actions: [
            {
              title: 'Done',
              pressAction: { id: 'done' },
            },
            {
              title: 'Snooze 10 min',
              pressAction: { id: 'snooze' },
            },
          ],
        },
      },
      trigger
    );

    return createdId;
  } catch (error) {
    console.error('❌ Error scheduling notification:', error);
    throw error;
  }
};

// Send an instant notification
export const sendInstantNotification = async (title: string, body: string) => {
  const channelId = await notifee.createChannel({
    id: 'default',
    name: 'Default Channel',
    importance: AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [300, 500, 300, 500],
    lights: true,
    lightColor: AndroidColor.YELLOW,
    bypassDnd: true,
    vibration: true,
  });
  await notifee.displayNotification({
    title,
    body,
    android: {
      channelId,
      smallIcon: 'ic_launcher', // Use dedicated notification icon (create via Android Studio)
      largeIcon: require('@/assets/images/icon.png'), // Uses the PNG icon from assets
      color: '#007AFF', // Tint the small icon to match your app's theme
      pressAction: {
        id: 'default',
      },
    },
  });
};

// Check notification permission status
export const checkNotificationPermission = async (): Promise<boolean> => {
  try {
    const settings = await notifee.getNotificationSettings();
    return settings.authorizationStatus >= 1; // 1 = AUTHORIZED, 2 = PROVISIONAL
  } catch (error) {
    console.error('Error checking notification permission:', error);
    return false;
  }
};

// Request notification permission if not already granted
export const requestNotificationPermissionIfNeeded = async (): Promise<boolean> => {
  try {
    const hasPermission = await checkNotificationPermission();
    if (hasPermission) {
      return true;
    }

    // Request permission
    const settings = await notifee.requestPermission();
    const granted = settings.authorizationStatus >= 1; // 1 = AUTHORIZED, 2 = PROVISIONAL
    
    if (granted) {
      // Setup channels if permission was just granted
      await notifee.createChannel({
        id: 'reminder',
        name: 'Reminder Channel',
      });
      console.log('✅ Notification permission granted and channels setup');
    }
    
    return granted;
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return false;
  }
};

// Compute next occurrence helper
export const computeNextOccurrence = (
  data: Pick<RecurringReminder, 'rule_type' | 'interval' | 'day_of_week' | 'day_of_month' | 'time_hour' | 'time_minute'>,
  from: DateTime
): DateTime => {
  const base = from.set({
    hour: data.time_hour,
    minute: data.time_minute,
    second: 0,
    millisecond: 0,
  });

  if (data.rule_type === 'every_n_days') {
    const interval = Math.max(1, data.interval || 1);
    return base.plus({ days: interval });
  }

  if (data.rule_type === 'weekly') {
    // Luxon weekday: 1=Mon ... 7=Sun
    const targetWeekday = data.day_of_week && data.day_of_week >= 1 && data.day_of_week <= 7
      ? data.day_of_week
      : base.weekday;
    let candidate = base;
    const delta = (targetWeekday + 7 - candidate.weekday) % 7;
    candidate = candidate.plus({ days: delta === 0 ? 7 : delta });
    return candidate;
  }

  if (data.rule_type === 'monthly') {
    const targetDay = data.day_of_month && data.day_of_month >= 1 && data.day_of_month <= 28
      ? data.day_of_month
      : Math.min(28, base.day);
    let candidate = base.plus({ months: 1 }).set({ day: targetDay });
    if (!candidate.isValid) {
      candidate = base.plus({ months: 1 }).endOf('month').set({
        hour: data.time_hour,
        minute: data.time_minute,
        second: 0,
        millisecond: 0,
      });
    }
    return candidate;
  }

  return base.plus({ days: 1 });
};
