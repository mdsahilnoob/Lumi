jest.mock('@/widgets/TodayWidget', () => ({
  __esModule: true,
  default: { updateSnapshot: jest.fn() },
}));

jest.mock('@/utils/database', () => {
  const db = { exportAll: jest.fn() };
  (globalThis as any).__mockDb = db;
  return { db };
});

import { DateTime } from 'luxon';
import TodayWidget from '@/widgets/TodayWidget';
import { db } from '@/utils/database';
import { updateTodayWidget } from '@/utils/widgetData';
import { useLanguageStore } from '@/app/store/languageStore';

const widget = TodayWidget as unknown as { updateSnapshot: jest.Mock };
const mockDb = db as unknown as { exportAll: jest.Mock };

const task = (id: number, status: 'todo' | 'done', title: string) => ({
  id,
  title,
  status,
  created_at: '2026-03-01T10:00:00.000Z',
});

const habit = (id: number, title: string, done: boolean, archived = false) => ({
  id,
  title,
  completions: { '2026-03-04': done },
  color: '#fff',
  archived,
  created_at: '2026-03-01T10:00:00.000Z',
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-03-04T10:00:00+05:30'));
  mockDb.exportAll.mockResolvedValue({
    tasks: [
      task(1, 'todo', 'Call mom'),
      task(2, 'done', 'Done task'),
      task(3, 'todo', 'Buy milk'),
      task(4, 'todo', 'Read'),
      task(5, 'todo', 'Walk'),
      task(6, 'todo', 'Extra'),
    ],
    memories: [],
    habits: [
      habit(1, 'Meditate', true),
      habit(2, 'Read', false),
      habit(3, 'Archived', true, true),
    ],
    reflections: [],
    recurring_reminders: [],
  });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('updateTodayWidget', () => {
  it('sends the first four open tasks and active habits', async () => {
    await updateTodayWidget();

    const snapshot = widget.updateSnapshot.mock.calls[0][0];
    expect(snapshot.updatedAt).toBeTruthy();
    expect(snapshot.tasks).toEqual([
      { title: 'Call mom', done: false },
      { title: 'Buy milk', done: false },
      { title: 'Read', done: false },
      { title: 'Walk', done: false },
    ]);
    expect(snapshot.habits).toEqual([
      { title: 'Meditate', done: true },
      { title: 'Read', done: false },
    ]);
    expect(snapshot.labels).toEqual({
      noTasks: 'No tasks for today',
      openToAdd: 'Open Lumi to add',
      quickAdd: '+ Quick add',
    });
  });

  it('localizes widget labels when Hindi is selected', async () => {
    useLanguageStore.setState({ language: 'hi' });
    await updateTodayWidget();

    expect(widget.updateSnapshot.mock.calls[0][0].labels).toEqual({
      noTasks: 'आज कोई कार्य नहीं',
      openToAdd: 'जोड़ने के लिए ल्यूमी खोलें',
      quickAdd: '+ त्वरित जोड़ें',
    });
    useLanguageStore.setState({ language: 'en' });
  });

  it('does not throw when the database is unavailable', async () => {
    mockDb.exportAll.mockRejectedValue(new Error('db closed'));

    await expect(updateTodayWidget()).resolves.toBeUndefined();
    expect(widget.updateSnapshot).not.toHaveBeenCalled();
  });
});
