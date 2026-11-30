/**
 * Database layer tests.
 *
 * `react-native-sqlite-storage` is faked in jest.setup.js. These tests assert
 * the SQL that DatabaseManager emits and the way it (de)serializes values —
 * the parts that are easy to break during refactors.
 */

import { db } from '@/utils/database';

const { executeSql } = (globalThis as any).__lumiMocks as { executeSql: jest.Mock };

type Row = Record<string, any>;

const rowsOf = (items: Row[]) => ({
  length: items.length,
  item: (index: number) => items[index],
});

const ok = (items: Row[] = [], insertId = 1) => [{ insertId, rows: rowsOf(items) }];

let initSql: string[] = [];

beforeAll(async () => {
  executeSql.mockClear();
  await db.init();
  initSql = executeSql.mock.calls.map(([sql]) => String(sql));
});

beforeEach(() => {
  executeSql.mockReset();
  executeSql.mockResolvedValue(ok());
});

describe('init', () => {
  it('creates every table on first launch', () => {
    const sql = initSql.join('\n');

    expect(sql).toContain('CREATE TABLE IF NOT EXISTS tasks');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS memories');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS habits');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS reflections');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS recurring_reminders');
  });

  it('adds the completed_at/archived/position columns for legacy databases', () => {
    const sql = initSql.join('\n');

    expect(sql).toContain('ALTER TABLE tasks ADD COLUMN completed_at');
    expect(sql).toContain('ALTER TABLE tasks ADD COLUMN tags');
    expect(sql).toContain('ALTER TABLE tasks ADD COLUMN pinned');
    expect(sql).toContain('ALTER TABLE memories ADD COLUMN pinned');
    expect(sql).toContain('ALTER TABLE memories ADD COLUMN archived');
    expect(sql).toContain('ALTER TABLE habits ADD COLUMN archived');
    expect(sql).toContain('ALTER TABLE habits ADD COLUMN position');
  });

  it('is idempotent — a second init does not touch the database', async () => {
    executeSql.mockClear();

    await db.init();

    expect(executeSql).not.toHaveBeenCalled();
  });
});

describe('tasks', () => {
  const createdTask: Row = {
    id: 42,
    title: 'Buy milk',
    description: null,
    due_date: null,
    reminder_date: null,
    status: 'todo',
    created_at: '2026-03-04 10:00:00',
    completed_at: null,
  };

  it('inserts a task with bound parameters and returns the created row', async () => {
    executeSql
      .mockResolvedValueOnce(ok([], 42))
      .mockResolvedValueOnce(ok([createdTask]));

    const task = await db.addTask({
      title: 'Buy milk',
      description: null,
      due_date: null,
      reminder_date: null,
      status: 'todo',
    });

    const [insertSql, insertParams] = executeSql.mock.calls[0];
    expect(insertSql).toContain('INSERT INTO tasks');
    expect(insertParams).toEqual(['Buy milk', null, null, null, 'todo', null, null, '[]', 0]);
    expect(task.id).toBe(42);
    expect(task.title).toBe('Buy milk');
  });

  it('coalesces optional strings to NULL instead of undefined', async () => {
    executeSql.mockResolvedValueOnce(ok([], 1)).mockResolvedValueOnce(ok([createdTask]));

    await db.addTask({ title: 'No extras', status: 'todo' });

    expect(executeSql.mock.calls[0][1]).toEqual([
      'No extras',
      null,
      null,
      null,
      'todo',
      null,
      null,
      '[]',
      0,
    ]);
  });

  it('serializes task tags on insert and parses them on read', async () => {
    executeSql
      .mockResolvedValueOnce(ok([], 7))
      .mockResolvedValueOnce(ok([{ ...createdTask, tags: '["family","urgent"]' }]));

    const task = await db.addTask({
      title: 'Call mom',
      status: 'todo',
      tags: ['family', 'urgent'],
    });

    expect(executeSql.mock.calls[0][1][7]).toBe('["family","urgent"]');
    expect(task.tags).toEqual(['family', 'urgent']);
  });

  it('sets completed_at when a task is marked done', async () => {
    await db.updateTask(7, { status: 'done' });

    const [sql, params] = executeSql.mock.calls[0];
    expect(sql).toBe('UPDATE tasks SET status = ?, completed_at = ? WHERE id = ?;');
    expect(params[0]).toBe('done');
    expect(typeof params[1]).toBe('string');
    expect(Number.isNaN(Date.parse(params[1]))).toBe(false);
    expect(params[2]).toBe(7);
  });

  it('clears completed_at when a task is moved back to todo', async () => {
    await db.updateTask(7, { status: 'todo' });

    const [, params] = executeSql.mock.calls[0];
    expect(params[1]).toBeNull();
  });

  it('serializes tags on update', async () => {
    await db.updateTask(1, { tags: ['later', 'work'] });

    expect(executeSql.mock.calls[0][0]).toBe('UPDATE tasks SET tags = ? WHERE id = ?;');
    expect(executeSql.mock.calls[0][1]).toEqual(['["later","work"]', 1]);
  });

  it('serializes the task pinned flag as an integer', async () => {
    await db.updateTask(4, { pinned: true });

    expect(executeSql.mock.calls[0][0]).toBe('UPDATE tasks SET pinned = ? WHERE id = ?;');
    expect(executeSql.mock.calls[0][1]).toEqual([1, 4]);
  });

  it('deletes completed tasks and returns the affected count', async () => {
    executeSql.mockResolvedValueOnce([{ rowsAffected: 3, rows: rowsOf([]) }]);

    await expect(db.deleteCompletedTasks()).resolves.toBe(3);
    expect(executeSql.mock.calls[0][0]).toBe("DELETE FROM tasks WHERE status = 'done';");
  });

  it('parses task tags for every row returned by getAllTasks', async () => {
    executeSql.mockResolvedValueOnce(
      ok([
        { ...createdTask, id: 1, tags: '["x"]' },
        { ...createdTask, id: 2, tags: '[]' },
      ])
    );

    const tasks = await db.getAllTasks();

    expect(tasks.map(task => task.tags)).toEqual([['x'], []]);
  });

  it('orders the task list by due date, then reminder date', async () => {
    executeSql.mockResolvedValueOnce(ok([createdTask]));

    const tasks = await db.getAllTasks();

    expect(executeSql.mock.calls[0][0]).toContain(
      "ORDER BY COALESCE(due_date, reminder_date, datetime('now')) ASC"
    );
    expect(tasks).toHaveLength(1);
  });

  it('interpolates the history window into the query', async () => {
    executeSql.mockResolvedValueOnce(ok([]));

    await db.getTaskHistory(7);

    expect(executeSql.mock.calls[0][0]).toContain('-7 days');
  });

  it('deletes by bound id', async () => {
    await db.deleteTask(9);

    expect(executeSql.mock.calls[0][0]).toBe('DELETE FROM tasks WHERE id = ?;');
    expect(executeSql.mock.calls[0][1]).toEqual([9]);
  });
});

describe('memories', () => {
  it('serializes tags to JSON on insert and parses them on read', async () => {
    executeSql
      .mockResolvedValueOnce(ok([], 3))
      .mockResolvedValueOnce(
        ok([
          {
            id: 3,
            title: 'Idea',
            content: 'Remember this',
            date: '2026-03-04',
            tags: '["idea","product"]',
            created_at: '2026-03-04 10:00:00',
          },
        ])
      );

    const memory = await db.addMemory({
      title: 'Idea',
      content: 'Remember this',
      date: '2026-03-04',
      tags: ['idea', 'product'],
    });

    expect(executeSql.mock.calls[0][1][3]).toBe('["idea","product"]');
    expect(memory.tags).toEqual(['idea', 'product']);
  });

  it('parses tags for every row returned by getAllMemories', async () => {
    executeSql.mockResolvedValueOnce(
      ok([
        { id: 1, title: 'A', content: '', date: '2026-03-01', tags: '["x"]', created_at: '' },
        { id: 2, title: 'B', content: '', date: '2026-03-02', tags: '[]', created_at: '' },
      ])
    );

    const memories = await db.getAllMemories();

    expect(memories.map(m => m.tags)).toEqual([['x'], []]);
  });

  it('serializes tags on update', async () => {
    await db.updateMemory(1, { tags: ['later'] });

    expect(executeSql.mock.calls[0][0]).toBe('UPDATE memories SET tags = ? WHERE id = ?;');
    expect(executeSql.mock.calls[0][1]).toEqual(['["later"]', 1]);
  });

  it('serializes note pin and archive flags as integers', async () => {
    await db.updateMemory(2, { pinned: true, archived: true });

    expect(executeSql.mock.calls[0][0]).toBe(
      'UPDATE memories SET pinned = ?, archived = ? WHERE id = ?;'
    );
    expect(executeSql.mock.calls[0][1]).toEqual([1, 1, 2]);
  });

  it('maps note pin/archive flags when reading rows', async () => {
    executeSql.mockResolvedValueOnce(
      ok([
        {
          id: 1,
          title: 'Pinned',
          content: '',
          date: '2026-03-01',
          tags: '[]',
          created_at: '',
          pinned: 1,
          archived: 0,
        },
      ])
    );

    const memories = await db.getAllMemories();

    expect(memories[0]).toEqual(
      expect.objectContaining({ pinned: true, archived: false })
    );
  });

  it('rejects unknown update columns instead of interpolating them into SQL', async () => {
    await expect(db.updateTask(1, { evil: 'x' } as any)).rejects.toThrow(
      /Invalid update column/
    );
  });

  it('drops undefined fields instead of nulling columns', async () => {
    await db.updateMemory(1, { title: undefined, content: 'kept' });

    expect(executeSql.mock.calls[0][0]).toBe('UPDATE memories SET content = ? WHERE id = ?;');
    expect(executeSql.mock.calls[0][1]).toEqual(['kept', 1]);
  });
});

describe('habits', () => {
  it('appends a new habit at max(position) + 1', async () => {
    executeSql
      .mockResolvedValueOnce(ok([{ maxPosition: 4 }]))
      .mockResolvedValueOnce(ok([], 10))
      .mockResolvedValueOnce(
        ok([
          {
            id: 10,
            title: 'Read',
            completions: '{}',
            color: '#ffffff',
            archived: 0,
            position: 5,
            created_at: '2026-03-04 10:00:00',
          },
        ])
      );

    const habit = await db.addHabit({ title: 'Read', completions: {}, color: '#ffffff' });

    expect(executeSql.mock.calls[1][1]).toEqual(['Read', '{}', '#ffffff', 0, 5, 7]);
    expect(habit.position).toBe(5);
    expect(habit.archived).toBe(false);
    expect(habit.completions).toEqual({});
  });

  it('stores archived habits as 1', async () => {
    executeSql
      .mockResolvedValueOnce(ok([{ maxPosition: null }]))
      .mockResolvedValueOnce(ok([], 1))
      .mockResolvedValueOnce(
        ok([
          {
            id: 1,
            title: 'Old',
            completions: '{}',
            color: '#fff',
            archived: 1,
            position: 1,
            created_at: '',
          },
        ])
      );

    const habit = await db.addHabit({
      title: 'Old',
      completions: {},
      color: '#fff',
      archived: true,
    });

    expect(executeSql.mock.calls[1][1][3]).toBe(1);
    expect(habit.archived).toBe(true);
  });

  it('JSON-encodes completions and converts booleans on update', async () => {
    await db.updateHabit(10, {
      completions: { '2026-03-04': true },
      archived: true,
    });

    const [sql, params] = executeSql.mock.calls[0];
    expect(sql).toBe('UPDATE habits SET completions = ?, archived = ? WHERE id = ?;');
    expect(params).toEqual(['{"2026-03-04":true}', 1, 10]);
  });

  it('parses completions when reading active habits', async () => {
    executeSql.mockResolvedValueOnce(
      ok([
        {
          id: 1,
          title: 'Read',
          completions: '{"2026-03-04":true}',
          color: '#fff',
          archived: 0,
          position: 1,
          created_at: '',
        },
      ])
    );

    const habits = await db.getAllHabits();

    expect(habits[0].completions).toEqual({ '2026-03-04': true });
    expect(executeSql.mock.calls[0][0]).toContain('archived = 0 OR archived IS NULL');
  });
});

describe('reflections', () => {
  it('inserts and returns the created reflection', async () => {
    executeSql.mockResolvedValueOnce(ok([], 8)).mockResolvedValueOnce(
      ok([
        {
          id: 8,
          date: '2026-03-04',
          content: 'Good day',
          created_at: '2026-03-04 21:00:00',
        },
      ])
    );

    const reflection = await db.addReflection({ date: '2026-03-04', content: 'Good day' });

    expect(executeSql.mock.calls[0][1]).toEqual(['2026-03-04', 'Good day']);
    expect(reflection.id).toBe(8);
  });

  it('returns reflections newest first', async () => {
    executeSql.mockResolvedValueOnce(ok([]));

    await db.getAllReflections();

    expect(executeSql.mock.calls[0][0]).toContain('ORDER BY date DESC');
  });
});

describe('recurring reminders', () => {
  it('binds nullable rule fields correctly', async () => {
    executeSql.mockResolvedValueOnce(ok([], 4)).mockResolvedValueOnce(
      ok([
        {
          id: 4,
          title: 'Meds',
          description: null,
          rule_type: 'every_n_days',
          interval: 2,
          day_of_week: null,
          day_of_month: null,
          time_hour: 9,
          time_minute: 0,
          next_occurrence: '2026-03-06T09:00:00.000+05:30',
          active: 1,
          created_at: '',
        },
      ])
    );

    await db.addRecurringReminder({
      title: 'Meds',
      rule_type: 'every_n_days',
      interval: 2,
      time_hour: 9,
      time_minute: 0,
      next_occurrence: '2026-03-06T09:00:00.000+05:30',
    });

    expect(executeSql.mock.calls[0][1]).toEqual([
      'Meds',
      null,
      'every_n_days',
      2,
      null,
      null,
      9,
      0,
      '2026-03-06T09:00:00.000+05:30',
      1,
    ]);
  });

  it('converts boolean updates to 0/1', async () => {
    await db.updateRecurringReminder(4, { active: false });

    expect(executeSql.mock.calls[0][1]).toEqual([0, 4]);
  });
});

describe('archived habits', () => {
  it('returns only archived habits and parses completions', async () => {
    executeSql.mockResolvedValueOnce(
      ok([
        {
          id: 2,
          title: 'Old habit',
          completions: '{"2026-03-01":true}',
          color: '#fff',
          archived: 1,
          position: 1,
          created_at: '',
        },
      ])
    );

    const habits = await db.getArchivedHabits();

    expect(executeSql.mock.calls[0][0]).toContain('archived = 1');
    expect(habits[0]).toEqual(
      expect.objectContaining({ archived: true, completions: { '2026-03-01': true } })
    );
  });

  it('honours an explicit position for a new habit', async () => {
    executeSql
      .mockResolvedValueOnce(ok([{ maxPosition: 4 }]))
      .mockResolvedValueOnce(ok([], 11))
      .mockResolvedValueOnce(
        ok([
          {
            id: 11,
            title: 'Pinned',
            completions: '{}',
            color: '#fff',
            archived: 0,
            position: 9,
            created_at: '',
          },
        ])
      );

    await db.addHabit({ title: 'Pinned', completions: {}, color: '#fff', position: 9 });

    expect(executeSql.mock.calls[1][1][4]).toBe(9);
  });
});

describe('reflection updates and deletes', () => {
  it('binds updated fields and the id', async () => {
    await db.updateReflection(2, { content: 'Edited' });

    expect(executeSql.mock.calls[0][0]).toBe(
      'UPDATE reflections SET content = ? WHERE id = ?;'
    );
    expect(executeSql.mock.calls[0][1]).toEqual(['Edited', 2]);
  });

  it('deletes a reflection by id', async () => {
    await db.deleteReflection(2);

    expect(executeSql.mock.calls[0][0]).toBe('DELETE FROM reflections WHERE id = ?;');
    expect(executeSql.mock.calls[0][1]).toEqual([2]);
  });
});

describe('recurring reminder reads and deletes', () => {
  it('returns only active reminders ordered by next occurrence', async () => {
    executeSql.mockResolvedValueOnce(ok([]));

    await db.getAllRecurringReminders();

    const sql = executeSql.mock.calls[0][0];
    expect(sql).toContain('active = 1');
    expect(sql).toContain('ORDER BY datetime(next_occurrence) ASC');
  });

  it('deletes a recurring reminder by id', async () => {
    await db.deleteRecurringReminder(4);

    expect(executeSql.mock.calls[0][0]).toBe(
      'DELETE FROM recurring_reminders WHERE id = ?;'
    );
    expect(executeSql.mock.calls[0][1]).toEqual([4]);
  });
});

describe('backup helpers', () => {
  it('exports parsed JSON columns for every table', async () => {
    executeSql
      .mockResolvedValueOnce(
        ok([
          {
            id: 1,
            title: 'Task',
            status: 'todo',
            created_at: '',
            completed_at: null,
            tags: '["home"]',
            pinned: 1,
          },
        ])
      )
      .mockResolvedValueOnce(
        ok([
          {
            id: 1,
            title: 'Note',
            content: '',
            date: '2026-03-04',
            tags: '["x"]',
            created_at: '',
            pinned: 1,
            archived: 1,
          },
        ])
      )
      .mockResolvedValueOnce(
        ok([
          {
            id: 1,
            title: 'Read',
            completions: '{"2026-03-04":true}',
            color: '#fff',
            archived: 1,
            position: 1,
            goal_per_week: 5,
            created_at: '',
          },
        ])
      )
      .mockResolvedValueOnce(
        ok([{ id: 1, date: '2026-03-04', content: 'Good', created_at: '' }])
      )
      .mockResolvedValueOnce(
        ok([
          {
            id: 1,
            title: 'Meds',
            rule_type: 'every_n_days',
            interval: 1,
            time_hour: 9,
            time_minute: 0,
            next_occurrence: '2026-03-05T09:00:00.000+05:30',
            active: 1,
            created_at: '',
          },
        ])
      );

    const data = await db.exportAll();

    expect(data.tasks).toHaveLength(1);
    expect(data.tasks[0].tags).toEqual(['home']);
    expect(data.tasks[0].pinned).toBe(true);
    expect(data.memories[0].tags).toEqual(['x']);
    expect(data.memories[0]).toEqual(
      expect.objectContaining({ pinned: true, archived: true })
    );
    expect(data.habits[0]).toEqual(
      expect.objectContaining({ archived: true, completions: { '2026-03-04': true } })
    );
    expect(data.recurring_reminders[0].active).toBe(true);
  });

  it('replaces tables and inserts rows inside a transaction', async () => {
    await db.importAll(
      {
        tasks: [
          {
            id: 1,
            title: 'Imported',
            status: 'todo',
            created_at: '2026-03-04T10:00:00.000Z',
            recurrence: 'daily',
            recurrence_interval: 1,
            tags: ['home'],
            pinned: true,
          },
        ],
        habits: [
          {
            id: 1,
            title: 'Read',
            completions: { '2026-03-04': true },
            color: '#fff',
            goal_per_week: 5,
            created_at: '',
          },
        ],
      },
      'replace'
    );

    const statements = executeSql.mock.calls.map(([sql]) => String(sql));
    expect(statements[0]).toBe('BEGIN TRANSACTION;');
    expect(statements).toContain('DELETE FROM tasks;');
    expect(statements).toContain('COMMIT;');

    const taskInsert = executeSql.mock.calls.find(([sql]) =>
      String(sql).includes('INSERT OR REPLACE INTO tasks')
    );
    expect(taskInsert).toBeTruthy();
    expect(taskInsert![1]).toEqual([
      1,
      'Imported',
      null,
      null,
      null,
      'todo',
      '2026-03-04T10:00:00.000Z',
      null,
      'daily',
      1,
      '["home"]',
      1,
    ]);

    const habitInsert = executeSql.mock.calls.find(([sql]) =>
      String(sql).includes('INSERT OR REPLACE INTO habits')
    );
    expect(habitInsert![1]).toEqual([
      1,
      'Read',
      '{"2026-03-04":true}',
      '#fff',
      0,
      null,
      5,
      '',
    ]);
  });
});
