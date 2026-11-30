import SQLite from 'react-native-sqlite-storage';

// Enable debugging in development
SQLite.DEBUG(true);
// Use the new WebSQL API
SQLite.enablePromise(true);

export interface Task {
  id?: number;
  title: string;
  description?: string | null;
  due_date?: string | null;
  reminder_date?: string | null; // Will store full datetime string
  status: 'todo' | 'done';
  created_at: string;
  completed_at?: string | null; // Track when task was completed
  recurrence?: 'daily' | 'weekly' | 'monthly' | 'every_n_days' | null;
  recurrence_interval?: number | null;
  tags?: string[];
  pinned?: boolean;
}

export interface Memory {
  id?: number;
  title: string;
  content: string;
  date: string;
  tags: string[];
  created_at: string;
  pinned?: boolean;
  archived?: boolean;
}

export interface Habit {
  id?: number;
  title: string;
  completions: Record<string, boolean>; // Map of ISO date strings to completion status
  color: string;
  archived?: boolean;
  position?: number;
  goal_per_week?: number;
  created_at: string;
}

export interface Reflection {
  id?: number;
  date: string;
  content: string;
  created_at: string;
}

export type RecurrenceRuleType = 'weekly' | 'monthly' | 'every_n_days';

export interface RecurringReminder {
  id?: number;
  title: string;
  description?: string | null;
  rule_type: RecurrenceRuleType;
  interval?: number | null; // used for every_n_days
  day_of_week?: number | null; // 1 (Mon) - 7 (Sun)
  day_of_month?: number | null; // 1 - 31
  time_hour: number; // 0-23
  time_minute: number; // 0-59
  next_occurrence: string; // ISO datetime
  active?: boolean;
  created_at: string;
}

const TASK_UPDATE_FIELDS = [
  'title',
  'description',
  'due_date',
  'reminder_date',
  'status',
  'completed_at',
  'recurrence',
  'recurrence_interval',
  'tags',
  'pinned',
] as const;
const MEMORY_UPDATE_FIELDS = ['title', 'content', 'date', 'tags', 'pinned', 'archived'] as const;
const HABIT_UPDATE_FIELDS = [
  'title',
  'completions',
  'color',
  'archived',
  'position',
  'goal_per_week',
] as const;
const REFLECTION_UPDATE_FIELDS = ['date', 'content'] as const;
const RECURRING_UPDATE_FIELDS = [
  'title',
  'description',
  'rule_type',
  'interval',
  'day_of_week',
  'day_of_month',
  'time_hour',
  'time_minute',
  'next_occurrence',
  'active',
] as const;

/**
 * Column names are interpolated into SQL, so only allow known columns and drop
 * undefined values (which would otherwise overwrite NOT NULL columns).
 */
function sanitizeUpdates(updates: Record<string, unknown>, allowed: readonly string[]) {
  const invalid = Object.keys(updates).filter(key => !allowed.includes(key));
  if (invalid.length > 0) {
    throw new Error(`Invalid update column(s): ${invalid.join(', ')}`);
  }

  return Object.fromEntries(
    Object.entries(updates).filter(([, value]) => value !== undefined)
  ) as Record<string, unknown>;
}

const parseStringArray = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value !== 'string' || !value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

class DatabaseManager {
  private database: SQLite.SQLiteDatabase | null = null;
  private static instance: DatabaseManager;
  private isInitializing: boolean = false;
  private initPromise: Promise<void> | null = null;

  private constructor() {}

  public static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  private async waitForInit(): Promise<void> {
    if (this.database) return;
    if (this.isInitializing) {
      await this.initPromise;
      return;
    }
    await this.init();
  }

  async init(): Promise<void> {
    if (this.database) return;
    if (this.isInitializing) {
      await this.initPromise;
      return;
    }

    this.isInitializing = true;
    this.initPromise = (async () => {
      try {
        const db = await SQLite.openDatabase({
          name: 'lumiDB.db',
          location: 'default',
        });
        this.database = db;
        await this.createTables();
        console.log('Database initialized successfully');
      } catch (error) {
        console.error('Error initializing database:', error);
        // Allow a retry instead of leaving a half-initialized handle around.
        this.database = null;
        throw error;
      } finally {
        this.isInitializing = false;
        this.initPromise = null;
      }
    })();

    await this.initPromise;
  }

  private async createTables(): Promise<void> {
    if (!this.database) {
      console.error('Database not initialized');
      return;
    }
    try {
      // Create tasks table if it doesn't exist
      await this.database.executeSql(`
        CREATE TABLE IF NOT EXISTS tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT,
          due_date TEXT,
          reminder_date TEXT,
          status TEXT NOT NULL DEFAULT 'todo',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          completed_at TEXT,
          recurrence TEXT,
          recurrence_interval INTEGER,
          tags TEXT NOT NULL DEFAULT '[]',
          pinned INTEGER NOT NULL DEFAULT 0
        )
      `);

      // Add completed_at column if it doesn't exist (for existing databases)
      try {
        await this.database.executeSql(`
          ALTER TABLE tasks ADD COLUMN completed_at TEXT
        `);
      } catch (error) {
        // Column already exists, ignore error
      }

      try {
        await this.database.executeSql(`
          ALTER TABLE tasks ADD COLUMN recurrence TEXT
        `);
      } catch (error) {
        // Column already exists, ignore error
      }

      try {
        await this.database.executeSql(`
          ALTER TABLE tasks ADD COLUMN recurrence_interval INTEGER
        `);
      } catch (error) {
        // Column already exists, ignore error
      }

      try {
        await this.database.executeSql(`
          ALTER TABLE tasks ADD COLUMN tags TEXT NOT NULL DEFAULT '[]'
        `);
      } catch (error) {
        // Column already exists, ignore error
      }

      try {
        await this.database.executeSql(`
          ALTER TABLE tasks ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0
        `);
      } catch (error) {
        // Column already exists, ignore error
      }

      // Create memories table
      await this.database.executeSql(`
        CREATE TABLE IF NOT EXISTS memories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          date TEXT NOT NULL,
          tags TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          pinned INTEGER NOT NULL DEFAULT 0,
          archived INTEGER NOT NULL DEFAULT 0
        )
      `);

      try {
        await this.database.executeSql(`
          ALTER TABLE memories ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0
        `);
      } catch (error) {
        // Column already exists, ignore error
      }

      try {
        await this.database.executeSql(`
          ALTER TABLE memories ADD COLUMN archived INTEGER NOT NULL DEFAULT 0
        `);
      } catch (error) {
        // Column already exists, ignore error
      }

      // Drop and recreate habits table with new schema
      await this.database.executeSql(`
        CREATE TABLE IF NOT EXISTS habits (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          completions TEXT NOT NULL,
          color TEXT NOT NULL,
          archived INTEGER DEFAULT 0,
          position INTEGER,
          goal_per_week INTEGER DEFAULT 7,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
      `);

      // Add archived and position columns if they don't exist (for existing databases)
      try {
        await this.database.executeSql(`
          ALTER TABLE habits ADD COLUMN archived INTEGER DEFAULT 0
        `);
      } catch (error) {
        // Column already exists, ignore error
      }

      try {
        await this.database.executeSql(`
          ALTER TABLE habits ADD COLUMN position INTEGER
        `);
      } catch (error) {
        // Column already exists, ignore error
      }

      try {
        await this.database.executeSql(`
          ALTER TABLE habits ADD COLUMN goal_per_week INTEGER DEFAULT 7
        `);
      } catch (error) {
        // Column already exists, ignore error
      }

      // Create reflections table
      await this.database.executeSql(`
        CREATE TABLE IF NOT EXISTS reflections (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          date TEXT NOT NULL,
          content TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
      `);

      console.log('Tables created successfully');
    } catch (error) {
      console.error('Error in createTables:', error);
      throw error;
    }

    // Recurring reminders table (created outside try/catch above to ensure legacy DBs get updated)
    try {
      await this.database.executeSql(`
        CREATE TABLE IF NOT EXISTS recurring_reminders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT,
          rule_type TEXT NOT NULL,
          interval INTEGER,
          day_of_week INTEGER,
          day_of_month INTEGER,
          time_hour INTEGER NOT NULL,
          time_minute INTEGER NOT NULL,
          next_occurrence TEXT NOT NULL,
          active INTEGER DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
      `);
    } catch (error) {
      console.error('Error ensuring recurring_reminders table:', error);
      throw error;
    }
  }

  // Tasks CRUD operations
  async getAllTasks(): Promise<Task[]> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [results] = await this.database.executeSql(
        'SELECT * FROM tasks ORDER BY COALESCE(due_date, reminder_date, datetime(\'now\')) ASC;'
      );
      const tasks: Task[] = [];
      for (let i = 0; i < results.rows.length; i++) {
        const row = results.rows.item(i);
        tasks.push({
          ...row,
          tags: parseStringArray(row.tags),
          pinned: row.pinned === 1,
        });
      }
      return tasks;
    } catch (error) {
      console.error('Error getting tasks:', error);
      throw error;
    }
  }

  async addTask(task: Omit<Task, 'id' | 'created_at'>): Promise<Task> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [result] = await this.database.executeSql(
        `INSERT INTO tasks (title, description, due_date, reminder_date, status, recurrence, recurrence_interval, tags, pinned)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          task.title,
          task.description || null,
          task.due_date || null,
          task.reminder_date || null,
          task.status || 'todo',
          task.recurrence || null,
          task.recurrence_interval ?? null,
          JSON.stringify(task.tags ?? []),
          task.pinned ? 1 : 0,
        ]
      );

      // Fetch the created task to get the created_at timestamp
      const [createdTask] = await this.database.executeSql(
        'SELECT * FROM tasks WHERE id = ?;',
        [result.insertId]
      );

      const row = createdTask.rows.item(0);
      return {
        ...row,
        tags: parseStringArray(row.tags),
        pinned: row.pinned === 1,
      };
    } catch (error) {
      console.error('Error adding task:', error);
      throw error;
    }
  }

  async updateTask(id: number, updates: Partial<Omit<Task, 'id'>>): Promise<void> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    // If marking as done, set completed_at timestamp
    if (updates.status === 'done') {
      updates.completed_at = new Date().toISOString();
    }
    // If marking as todo, clear completed_at timestamp
    else if (updates.status === 'todo') {
      updates.completed_at = null;
    }

    const safeUpdates = sanitizeUpdates(
      updates as Record<string, unknown>,
      TASK_UPDATE_FIELDS
    );
    const updateFields = Object.keys(safeUpdates)
      .map(key => `${key} = ?`)
      .join(', ');
    const values = Object.entries(safeUpdates).map(([key, value]) => {
      if (key === 'tags') return JSON.stringify(value ?? []);
      if (key === 'pinned' || key === 'archived') return value ? 1 : 0;
      return value;
    });

    if (updateFields.length === 0) return;

    try {
      await this.database.executeSql(`UPDATE tasks SET ${updateFields} WHERE id = ?;`, [
        ...values,
        id,
      ]);
    } catch (error) {
      console.error('Error updating task:', error);
      throw error;
    }
  }

  async deleteTask(id: number): Promise<void> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      await this.database.executeSql('DELETE FROM tasks WHERE id = ?;', [id]);
    } catch (error) {
      console.error('Error deleting task:', error);
      throw error;
    }
  }

  async deleteCompletedTasks(): Promise<number> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [result] = await this.database.executeSql(
        "DELETE FROM tasks WHERE status = 'done';"
      );
      return result.rowsAffected ?? 0;
    } catch (error) {
      console.error('Error clearing completed tasks:', error);
      throw error;
    }
  }

  async getTaskHistory(days: number = 30): Promise<Task[]> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [results] = await this.database.executeSql(
        `SELECT * FROM tasks 
         WHERE completed_at IS NOT NULL 
         AND datetime(completed_at) >= datetime('now', '-${days} days')
         ORDER BY completed_at DESC;`
      );
      const tasks: Task[] = [];
      for (let i = 0; i < results.rows.length; i++) {
        const row = results.rows.item(i);
        tasks.push({
          ...row,
          tags: parseStringArray(row.tags),
          pinned: row.pinned === 1,
        });
      }
      return tasks;
    } catch (error) {
      console.error('Error getting task history:', error);
      throw error;
    }
  }

  // Memories CRUD operations
  async getAllMemories(): Promise<Memory[]> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [results] = await this.database.executeSql(
        'SELECT * FROM memories ORDER BY date DESC;'
      );
      const memories: Memory[] = [];
      for (let i = 0; i < results.rows.length; i++) {
        const item = results.rows.item(i);
        memories.push({
          ...item,
          tags: JSON.parse(item.tags),
          pinned: item.pinned === 1,
          archived: item.archived === 1,
        });
      }
      return memories;
    } catch (error) {
      console.error('Error getting memories:', error);
      throw error;
    }
  }

  async addMemory(memory: Omit<Memory, 'id' | 'created_at'>): Promise<Memory> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [result] = await this.database.executeSql(
        `INSERT INTO memories (title, content, date, tags, pinned, archived)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [
          memory.title,
          memory.content,
          memory.date,
          JSON.stringify(memory.tags),
          memory.pinned ? 1 : 0,
          memory.archived ? 1 : 0,
        ]
      );

      // Fetch the created memory to get the created_at timestamp
      const [createdMemory] = await this.database.executeSql(
        'SELECT * FROM memories WHERE id = ?;',
        [result.insertId]
      );
      const item = createdMemory.rows.item(0);
      return {
        ...item,
        tags: JSON.parse(item.tags),
        pinned: item.pinned === 1,
        archived: item.archived === 1,
      };
    } catch (error) {
      console.error('Error adding memory:', error);
      throw error;
    }
  }

  async updateMemory(id: number, updates: Partial<Omit<Memory, 'id'>>): Promise<void> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    const safeUpdates = sanitizeUpdates(
      updates as Record<string, unknown>,
      MEMORY_UPDATE_FIELDS
    );
    const updateFields = Object.keys(safeUpdates)
      .map(key => `${key} = ?`)
      .join(', ');
    const values = Object.entries(safeUpdates).map(([key, value]) => {
      if (key === 'tags') {
        return JSON.stringify(value);
      }
      if (key === 'pinned' || key === 'archived') {
        return value ? 1 : 0;
      }
      return value;
    });

    if (updateFields.length === 0) return;

    try {
      await this.database.executeSql(`UPDATE memories SET ${updateFields} WHERE id = ?;`, [
        ...values,
        id,
      ]);
    } catch (error) {
      console.error('Error updating memory:', error);
      throw error;
    }
  }

  async deleteMemory(id: number): Promise<void> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      await this.database.executeSql('DELETE FROM memories WHERE id = ?;', [id]);
    } catch (error) {
      console.error('Error deleting memory:', error);
      throw error;
    }
  }

  // Habits CRUD operations
  async getAllHabits(): Promise<Habit[]> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [results] = await this.database.executeSql(
        'SELECT * FROM habits WHERE archived = 0 OR archived IS NULL ORDER BY COALESCE(position, id) ASC;'
      );
      const habits: Habit[] = [];
      for (let i = 0; i < results.rows.length; i++) {
        const item = results.rows.item(i);
        habits.push({
          ...item,
          archived: item.archived === 1,
          completions: JSON.parse(item.completions),
        });
      }
      return habits;
    } catch (error) {
      console.error('Error getting habits:', error);
      throw error;
    }
  }

  async getArchivedHabits(): Promise<Habit[]> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [results] = await this.database.executeSql(
        'SELECT * FROM habits WHERE archived = 1 ORDER BY COALESCE(position, id) ASC;'
      );
      const habits: Habit[] = [];
      for (let i = 0; i < results.rows.length; i++) {
        const item = results.rows.item(i);
        habits.push({
          ...item,
          archived: item.archived === 1,
          completions: JSON.parse(item.completions),
        });
      }
      return habits;
    } catch (error) {
      console.error('Error getting archived habits:', error);
      throw error;
    }
  }

  async addHabit(habit: Omit<Habit, 'id' | 'created_at'>): Promise<Habit> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      // Get max position to add new habit at the end
      const [posResult] = await this.database.executeSql(
        'SELECT MAX(position) as maxPosition FROM habits WHERE archived = 0 OR archived IS NULL;'
      );
      const maxPosition = posResult.rows.item(0).maxPosition || 0;
      const newPosition = maxPosition + 1;

      const [result] = await this.database.executeSql(
        `INSERT INTO habits (title, completions, color, archived, position, goal_per_week)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [
          habit.title,
          JSON.stringify(habit.completions),
          habit.color,
          habit.archived ? 1 : 0,
          habit.position !== undefined ? habit.position : newPosition,
          habit.goal_per_week ?? 7,
        ]
      );

      // Fetch the created habit to get the created_at timestamp
      const [createdHabit] = await this.database.executeSql(
        'SELECT * FROM habits WHERE id = ?;',
        [result.insertId]
      );
      const item = createdHabit.rows.item(0);
      return {
        ...item,
        archived: item.archived === 1,
        completions: JSON.parse(item.completions),
      };
    } catch (error) {
      console.error('Error adding habit:', error);
      throw error;
    }
  }

  async updateHabit(id: number, updates: Partial<Omit<Habit, 'id'>>): Promise<void> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    const safeUpdates = sanitizeUpdates(
      updates as Record<string, unknown>,
      HABIT_UPDATE_FIELDS
    );
    const updateFields = Object.keys(safeUpdates)
      .map(key => `${key} = ?`)
      .join(', ');
    const values = Object.entries(safeUpdates).map(([key, value]) => {
      if (key === 'completions') {
        return JSON.stringify(value);
      }
      if (key === 'archived') {
        return value ? 1 : 0;
      }
      return value;
    });

    if (updateFields.length === 0) return;

    try {
      await this.database.executeSql(`UPDATE habits SET ${updateFields} WHERE id = ?;`, [
        ...values,
        id,
      ]);
    } catch (error) {
      console.error('Error updating habit:', error);
      throw error;
    }
  }

  async deleteHabit(id: number): Promise<void> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      await this.database.executeSql('DELETE FROM habits WHERE id = ?;', [id]);
    } catch (error) {
      console.error('Error deleting habit:', error);
      throw error;
    }
  }

  // Reflections CRUD operations
  async getAllReflections(): Promise<Reflection[]> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [results] = await this.database.executeSql(
        'SELECT * FROM reflections ORDER BY date DESC;'
      );
      const reflections: Reflection[] = [];
      for (let i = 0; i < results.rows.length; i++) {
        reflections.push(results.rows.item(i));
      }
      return reflections;
    } catch (error) {
      console.error('Error getting reflections:', error);
      throw error;
    }
  }

  async addReflection(reflection: Omit<Reflection, 'id' | 'created_at'>): Promise<Reflection> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [result] = await this.database.executeSql(
        `INSERT INTO reflections (date, content)
         VALUES (?, ?);`,
        [reflection.date, reflection.content]
      );

      // Fetch the created reflection to get the created_at timestamp
      const [createdReflection] = await this.database.executeSql(
        'SELECT * FROM reflections WHERE id = ?;',
        [result.insertId]
      );
      return createdReflection.rows.item(0);
    } catch (error) {
      console.error('Error adding reflection:', error);
      throw error;
    }
  }

  async updateReflection(id: number, updates: Partial<Omit<Reflection, 'id'>>): Promise<void> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    const safeUpdates = sanitizeUpdates(
      updates as Record<string, unknown>,
      REFLECTION_UPDATE_FIELDS
    );
    const updateFields = Object.keys(safeUpdates)
      .map(key => `${key} = ?`)
      .join(', ');
    const values = Object.values(safeUpdates);

    if (updateFields.length === 0) return;

    try {
      await this.database.executeSql(
        `UPDATE reflections SET ${updateFields} WHERE id = ?;`,
        [...values, id]
      );
    } catch (error) {
      console.error('Error updating reflection:', error);
      throw error;
    }
  }

  async deleteReflection(id: number): Promise<void> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      await this.database.executeSql('DELETE FROM reflections WHERE id = ?;', [id]);
    } catch (error) {
      console.error('Error deleting reflection:', error);
      throw error;
    }
  }

  // Recurring reminders CRUD operations
  async getAllRecurringReminders(): Promise<RecurringReminder[]> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [results] = await this.database.executeSql(
        `SELECT * FROM recurring_reminders WHERE active = 1 ORDER BY datetime(next_occurrence) ASC;`
      );
      const items: RecurringReminder[] = [];
      for (let i = 0; i < results.rows.length; i++) {
        items.push(results.rows.item(i));
      }
      return items;
    } catch (error) {
      console.error('Error getting recurring reminders:', error);
      throw error;
    }
  }

  async addRecurringReminder(reminder: Omit<RecurringReminder, 'id' | 'created_at' | 'active'> & { active?: boolean }): Promise<RecurringReminder> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    try {
      const [result] = await this.database.executeSql(
        `INSERT INTO recurring_reminders 
          (title, description, rule_type, interval, day_of_week, day_of_month, time_hour, time_minute, next_occurrence, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          reminder.title,
          reminder.description || null,
          reminder.rule_type,
          reminder.interval ?? null,
          reminder.day_of_week ?? null,
          reminder.day_of_month ?? null,
          reminder.time_hour,
          reminder.time_minute,
          reminder.next_occurrence,
          reminder.active === false ? 0 : 1,
        ]
      );

      const [created] = await this.database.executeSql(
        'SELECT * FROM recurring_reminders WHERE id = ?;',
        [result.insertId]
      );
      return created.rows.item(0);
    } catch (error) {
      console.error('Error adding recurring reminder:', error);
      throw error;
    }
  }

  async updateRecurringReminder(id: number, updates: Partial<Omit<RecurringReminder, 'id'>>): Promise<void> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    const safeUpdates = sanitizeUpdates(
      updates as Record<string, unknown>,
      RECURRING_UPDATE_FIELDS
    );
    const updateFields = Object.keys(safeUpdates)
      .map(key => `${key} = ?`)
      .join(', ');
    const values = Object.values(safeUpdates).map(v => {
      if (typeof v === 'boolean') return v ? 1 : 0;
      return v;
    });

    if (updateFields.length === 0) return;

    try {
      await this.database.executeSql(`UPDATE recurring_reminders SET ${updateFields} WHERE id = ?;`, [
        ...values,
        id,
      ]);
    } catch (error) {
      console.error('Error updating recurring reminder:', error);
      throw error;
    }
  }

  async deleteRecurringReminder(id: number): Promise<void> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');
    try {
      await this.database.executeSql('DELETE FROM recurring_reminders WHERE id = ?;', [id]);
    } catch (error) {
      console.error('Error deleting recurring reminder:', error);
      throw error;
    }
  }

  // ------------------------------------------------------------------
  // Backup / restore
  // ------------------------------------------------------------------

  async exportAll(): Promise<{
    tasks: Task[];
    memories: Memory[];
    habits: Habit[];
    reflections: Reflection[];
    recurring_reminders: RecurringReminder[];
  }> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    const readAll = async <T>(table: string, map: (item: any) => T): Promise<T[]> => {
      const [result] = await this.database!.executeSql(`SELECT * FROM ${table};`);
      const rows: T[] = [];
      for (let i = 0; i < result.rows.length; i++) {
        rows.push(map(result.rows.item(i)));
      }
      return rows;
    };

    const [tasks, memories, habits, reflections, recurring] = await Promise.all([
      readAll<Task>('tasks', item => ({
        ...item,
        tags: parseStringArray(item.tags),
        pinned: item.pinned === 1,
      })),
      readAll<Memory>('memories', item => ({
        ...item,
        tags: JSON.parse(item.tags),
        pinned: item.pinned === 1,
        archived: item.archived === 1,
      })),
      readAll<Habit>('habits', item => ({
        ...item,
        archived: item.archived === 1,
        completions: JSON.parse(item.completions),
      })),
      readAll<Reflection>('reflections', item => item),
      readAll<RecurringReminder>('recurring_reminders', item => ({
        ...item,
        active: item.active === 1,
      })),
    ]);

    return {
      tasks,
      memories,
      habits,
      reflections,
      recurring_reminders: recurring,
    };
  }

  async importAll(
    payload: {
      tasks?: Task[];
      memories?: Memory[];
      habits?: Habit[];
      reflections?: Reflection[];
      recurring_reminders?: RecurringReminder[];
    },
    mode: 'replace' | 'merge' = 'replace'
  ): Promise<{ tasks: number; memories: number; habits: number; reflections: number; recurring: number }> {
    await this.waitForInit();
    if (!this.database) throw new Error('Database not initialized');

    const insertOrReplace = 'INSERT OR REPLACE';

    await this.database.executeSql('BEGIN TRANSACTION;');
    try {
      if (mode === 'replace') {
        await this.database.executeSql('DELETE FROM tasks;');
        await this.database.executeSql('DELETE FROM memories;');
        await this.database.executeSql('DELETE FROM habits;');
        await this.database.executeSql('DELETE FROM reflections;');
        await this.database.executeSql('DELETE FROM recurring_reminders;');
      }

      for (const task of payload.tasks ?? []) {
        await this.database.executeSql(
          `${insertOrReplace} INTO tasks
           (id, title, description, due_date, reminder_date, status, created_at, completed_at,
            recurrence, recurrence_interval, tags, pinned)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            task.id ?? null,
            task.title,
            task.description ?? null,
            task.due_date ?? null,
            task.reminder_date ?? null,
            task.status ?? 'todo',
            task.created_at ?? new Date().toISOString(),
            task.completed_at ?? null,
            task.recurrence ?? null,
            task.recurrence_interval ?? null,
            JSON.stringify(task.tags ?? []),
            task.pinned ? 1 : 0,
          ]
        );
      }

      for (const memory of payload.memories ?? []) {
        await this.database.executeSql(
          `${insertOrReplace} INTO memories (id, title, content, date, tags, created_at, pinned, archived)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            memory.id ?? null,
            memory.title,
            memory.content,
            memory.date,
            JSON.stringify(memory.tags ?? []),
            memory.created_at ?? new Date().toISOString(),
            memory.pinned ? 1 : 0,
            memory.archived ? 1 : 0,
          ]
        );
      }

      for (const habit of payload.habits ?? []) {
        await this.database.executeSql(
          `${insertOrReplace} INTO habits
           (id, title, completions, color, archived, position, goal_per_week, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            habit.id ?? null,
            habit.title,
            JSON.stringify(habit.completions ?? {}),
            habit.color,
            habit.archived ? 1 : 0,
            habit.position ?? null,
            habit.goal_per_week ?? 7,
            habit.created_at ?? new Date().toISOString(),
          ]
        );
      }

      for (const reflection of payload.reflections ?? []) {
        await this.database.executeSql(
          `${insertOrReplace} INTO reflections (id, date, content, created_at)
           VALUES (?, ?, ?, ?);`,
          [
            reflection.id ?? null,
            reflection.date,
            reflection.content,
            reflection.created_at ?? new Date().toISOString(),
          ]
        );
      }

      for (const reminder of payload.recurring_reminders ?? []) {
        await this.database.executeSql(
          `${insertOrReplace} INTO recurring_reminders
           (id, title, description, rule_type, interval, day_of_week, day_of_month,
            time_hour, time_minute, next_occurrence, active, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            reminder.id ?? null,
            reminder.title,
            reminder.description ?? null,
            reminder.rule_type,
            reminder.interval ?? null,
            reminder.day_of_week ?? null,
            reminder.day_of_month ?? null,
            reminder.time_hour,
            reminder.time_minute,
            reminder.next_occurrence,
            reminder.active === false ? 0 : 1,
            reminder.created_at ?? new Date().toISOString(),
          ]
        );
      }

      await this.database.executeSql('COMMIT;');
    } catch (error) {
      await this.database.executeSql('ROLLBACK;');
      throw error;
    }

    return {
      tasks: payload.tasks?.length ?? 0,
      memories: payload.memories?.length ?? 0,
      habits: payload.habits?.length ?? 0,
      reflections: payload.reflections?.length ?? 0,
      recurring: payload.recurring_reminders?.length ?? 0,
    };
  }
}

export const db = DatabaseManager.getInstance();
