const mockFiles: Record<string, string> = {};
let mockDocumentContents = '';
let mockPickCanceled = false;

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  EncodingType: { UTF8: 'utf8' },
  getInfoAsync: jest.fn(async () => ({ exists: true })),
  makeDirectoryAsync: jest.fn(async () => undefined),
  writeAsStringAsync: jest.fn(async (uri: string, contents: string) => {
    mockFiles[uri] = contents;
  }),
  readAsStringAsync: jest.fn(async () => mockDocumentContents),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(async () =>
    mockPickCanceled
      ? { canceled: true, assets: null }
      : { canceled: false, assets: [{ uri: 'file:///doc.json' }] }
  ),
}));

jest.mock('expo-crypto', () => ({
  getRandomBytes: jest.fn((length: number) => new Uint8Array(length).fill(7)),
}));

jest.mock('react-native-share', () => ({
  __esModule: true,
  default: { open: jest.fn(async () => ({})) },
}));

jest.mock('@/utils/database', () => {
  const db = { exportAll: jest.fn(), importAll: jest.fn() };
  (globalThis as any).__mockDb = db;
  return { db };
});

jest.mock('@/utils/tools', () => ({
  scheduleNotification: jest.fn(async () => 'scheduled'),
  taskNotificationId: (id: number | string) => `task-${id}`,
  recurringNotificationId: (id: number | string) => `recurring-${id}`,
}));

import Share from 'react-native-share';
import { db } from '@/utils/database';
import { scheduleNotification } from '@/utils/tools';
import {
  buildBackup,
  decryptBackup,
  encryptBackup,
  exportCsvFiles,
  exportEncryptedBackup,
  exportJsonBackup,
  importJsonBackup,
  rescheduleImportedNotifications,
  type BackupPayload,
} from '@/utils/exportImport';

const mockDb = db as unknown as {
  exportAll: jest.Mock;
  importAll: jest.Mock;
};
const share = Share as unknown as { open: jest.Mock };
const schedule = scheduleNotification as jest.Mock;

const emptyPayload = (): BackupPayload => ({
  app: 'lumi',
  version: 1,
  exportedAt: '2026-03-04T10:00:00.000Z',
  data: {
    tasks: [],
    memories: [],
    habits: [],
    reflections: [],
    recurring_reminders: [],
  },
});

const populated = (): BackupPayload => ({
  ...emptyPayload(),
  data: {
    tasks: [
      {
        id: 1,
        title: 'Call mom',
        description: null,
        status: 'todo',
        due_date: '2026-03-05T09:00:00.000+05:30',
        reminder_date: '2026-03-05T09:00:00.000+05:30',
        created_at: '2026-03-04T10:00:00.000Z',
        completed_at: null,
        recurrence: null,
        recurrence_interval: null,
      },
    ],
    memories: [{ id: 1, title: 'Note', content: 'Body', date: '2026-03-04', tags: ['x'] }],
    habits: [
      {
        id: 1,
        title: 'Read',
        completions: { '2026-03-04': true },
        color: '#fff',
        archived: false,
        position: 1,
        goal_per_week: 5,
      },
    ],
    reflections: [{ id: 1, date: '2026-03-04', content: 'Good day' }],
    recurring_reminders: [
      {
        id: 1,
        title: 'Meds',
        rule_type: 'every_n_days',
        interval: 1,
        time_hour: 9,
        time_minute: 0,
        next_occurrence: '2026-03-05T09:00:00.000+05:30',
        active: true,
      },
    ],
  },
});

beforeEach(() => {
  jest.clearAllMocks();
  Object.keys(mockFiles).forEach(key => delete mockFiles[key]);
  mockPickCanceled = false;
  mockDb.exportAll.mockResolvedValue(populated().data);
  mockDb.importAll.mockResolvedValue({
    tasks: 1,
    memories: 1,
    habits: 1,
    reflections: 1,
    recurring: 1,
  });
});

describe('backup metadata', () => {
  it('wraps the exported data with app/version metadata', async () => {
    const payload = await buildBackup();

    expect(payload.app).toBe('lumi');
    expect(payload.version).toBe(1);
    expect(payload.data.tasks).toHaveLength(1);
    expect(Date.parse(payload.exportedAt)).not.toBeNaN();
  });
});

describe('JSON export', () => {
  it('writes a JSON file and opens the share sheet', async () => {
    const { uri } = await exportJsonBackup();

    expect(uri).toContain('lumi-backup-');
    expect(JSON.parse(mockFiles[uri]).data.tasks).toHaveLength(1);
    expect(share.open).toHaveBeenCalledWith(
      expect.objectContaining({ url: uri, type: 'application/json' })
    );
  });
});

describe('encryption', () => {
  it('round-trips an encrypted backup', async () => {
    const encrypted = await encryptBackup('secret1', populated());

    expect(encrypted.encrypted).toBe(true);
    expect(encrypted.ciphertext).not.toContain('Call mom');

    const decrypted = await decryptBackup('secret1', encrypted);
    expect(decrypted.data.tasks[0].title).toBe('Call mom');
  });

  it('rejects a wrong password', async () => {
    const encrypted = await encryptBackup('secret1', populated());

    await expect(decryptBackup('wrong-password', encrypted)).rejects.toThrow();
  });

  it('requires a password of at least six characters', async () => {
    await expect(encryptBackup('short', populated())).rejects.toThrow(
      /at least 6 characters/
    );
  });

  it('exports an .lumi file', async () => {
    const { uri } = await exportEncryptedBackup('secret1');

    expect(uri).toContain('.lumi');
    expect(JSON.parse(mockFiles[uri]).encrypted).toBe(true);
    expect(share.open).toHaveBeenCalled();
  });
});

describe('CSV export', () => {
  it('writes four CSV files and shares them together', async () => {
    const files = await exportCsvFiles();

    expect(files).toHaveLength(4);
    expect(files.every(file => file.endsWith('.csv'))).toBe(true);
    expect(mockFiles[files[0]]).toContain('Call mom');
    expect(share.open).toHaveBeenCalledWith(
      expect.objectContaining({ urls: files, type: 'text/csv' })
    );
  });
});

describe('import', () => {
  it('restores a plain JSON backup', async () => {
    mockDocumentContents = JSON.stringify(populated());

    const result = await importJsonBackup();

    expect(result.canceled).toBe(false);
    expect(result.encrypted).toBe(false);
    expect(mockDb.importAll).toHaveBeenCalledWith(populated().data, 'replace');
    expect(result.counts).toEqual({
      tasks: 1,
      memories: 1,
      habits: 1,
      reflections: 1,
      recurring: 1,
    });
  });

  it('restores an encrypted backup with its password', async () => {
    const encrypted = await encryptBackup('secret1', populated());
    mockDocumentContents = JSON.stringify(encrypted);

    const result = await importJsonBackup('secret1');

    expect(result.encrypted).toBe(true);
    expect(mockDb.importAll).toHaveBeenCalledTimes(1);
  });

  it('requires the password for an encrypted file', async () => {
    const encrypted = await encryptBackup('secret1', populated());
    mockDocumentContents = JSON.stringify(encrypted);

    await expect(importJsonBackup()).rejects.toThrow(/encrypted/i);
    expect(mockDb.importAll).not.toHaveBeenCalled();
  });

  it('reports a canceled picker', async () => {
    mockPickCanceled = true;

    await expect(importJsonBackup()).resolves.toEqual({ canceled: true });
  });

  it('rejects an unrelated file', async () => {
    mockDocumentContents = JSON.stringify({ hello: 'world' });

    await expect(importJsonBackup()).rejects.toThrow(/valid Lumi backup/);
  });
});

describe('reschedule after restore', () => {
  it('arms only future task and recurring reminders', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-03-04T10:00:00+05:30'));

    mockDb.exportAll.mockResolvedValue({
      ...populated().data,
      tasks: [
        ...populated().data.tasks,
        {
          id: 2,
          title: 'Past',
          reminder_date: '2026-03-01T09:00:00.000+05:30',
          status: 'todo',
          created_at: '',
        },
      ],
    });

    await rescheduleImportedNotifications();

    expect(schedule).toHaveBeenCalledWith(
      'Call mom',
      null,
      expect.anything(),
      'task-1'
    );
    expect(schedule).not.toHaveBeenCalledWith(
      'Past',
      null,
      expect.anything(),
      'task-2'
    );
    expect(schedule).toHaveBeenCalledWith(
      'Meds',
      null,
      expect.anything(),
      'recurring-1'
    );

    jest.useRealTimers();
  });
});
