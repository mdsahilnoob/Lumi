import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Crypto from 'expo-crypto';
import { gcm } from '@noble/ciphers/aes';
import { pbkdf2 } from '@noble/hashes/pbkdf2';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes, utf8ToBytes, bytesToUtf8 } from '@noble/hashes/utils';
import Share from 'react-native-share';
import { DateTime } from 'luxon';
import { db } from './database';
import { taskNotificationId, recurringNotificationId, scheduleNotification } from './tools';

export interface BackupPayload {
  app: 'lumi';
  version: 1;
  exportedAt: string;
  data: {
    tasks: any[];
    memories: any[];
    habits: any[];
    reflections: any[];
    recurring_reminders: any[];
  };
}

export interface EncryptedBackup {
  app: 'lumi';
  version: 1;
  encrypted: true;
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  exportedAt: string;
}

const BACKUP_VERSION = 1;
const KDF_ITERATIONS = 210_000;

const backupDir = () => `${FileSystem.cacheDirectory ?? ''}lumi-backup/`;

const ensureDir = async () => {
  const dir = backupDir();
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
  return dir;
};

const writeFile = async (name: string, contents: string) => {
  const dir = await ensureDir();
  const uri = `${dir}${name}`;
  await FileSystem.writeAsStringAsync(uri, contents, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return uri;
};

export const buildBackup = async (): Promise<BackupPayload> => {
  const data = await db.exportAll();
  return {
    app: 'lumi',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
};

export const exportJsonBackup = async (): Promise<{ uri: string; payload: BackupPayload }> => {
  const payload = await buildBackup();
  const stamp = DateTime.now().toFormat('yyyy-LL-dd');
  const uri = await writeFile(`lumi-backup-${stamp}.json`, JSON.stringify(payload, null, 2));

  await Share.open({
    title: 'Lumi backup',
    url: uri,
    type: 'application/json',
    filename: `lumi-backup-${stamp}.json`,
  });

  return { uri, payload };
};

const csvCell = (value: unknown) => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const toCsv = (headers: string[], rows: unknown[][]) => {
  return [headers, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
};

const tasksCsv = (tasks: any[]) =>
  toCsv(
    [
      'id',
      'title',
      'description',
      'status',
      'due_date',
      'reminder_date',
      'created_at',
      'completed_at',
      'tags',
      'pinned',
    ],
    tasks.map(task => [
      task.id,
      task.title,
      task.description,
      task.status,
      task.due_date,
      task.reminder_date,
      task.created_at,
      task.completed_at,
      (task.tags ?? []).join('|'),
      task.pinned ? 'true' : 'false',
    ])
  );

const memoriesCsv = (memories: any[]) =>
  toCsv(
    ['id', 'title', 'content', 'date', 'tags', 'created_at', 'pinned', 'archived'],
    memories.map(memory => [
      memory.id,
      memory.title,
      memory.content,
      memory.date,
      (memory.tags ?? []).join('|'),
      memory.created_at,
      memory.pinned ? 'true' : 'false',
      memory.archived ? 'true' : 'false',
    ])
  );

const habitsCsv = (habits: any[]) =>
  toCsv(
    ['id', 'title', 'color', 'archived', 'position', 'created_at', 'completion_count'],
    habits.map(habit => [
      habit.id,
      habit.title,
      habit.color,
      habit.archived ? 'true' : 'false',
      habit.position,
      habit.created_at,
      Object.values(habit.completions ?? {}).filter(Boolean).length,
    ])
  );

const reflectionsCsv = (reflections: any[]) =>
  toCsv(
    ['id', 'date', 'content', 'created_at'],
    reflections.map(reflection => [
      reflection.id,
      reflection.date,
      reflection.content,
      reflection.created_at,
    ])
  );

const deriveKey = (password: string, salt: Uint8Array) =>
  pbkdf2(sha256, password, salt, { c: KDF_ITERATIONS, dkLen: 32 });

export const encryptBackup = async (
  password: string,
  payload: BackupPayload
): Promise<EncryptedBackup> => {
  if (password.length < 6) {
    throw new Error('Use a password with at least 6 characters.');
  }

  const salt = Crypto.getRandomBytes(16);
  const iv = Crypto.getRandomBytes(12);
  const key = deriveKey(password, salt);
  const plaintext = utf8ToBytes(JSON.stringify(payload));
  const ciphertext = gcm(key, iv).encrypt(plaintext);

  return {
    app: 'lumi',
    version: 1,
    encrypted: true,
    kdf: 'PBKDF2-SHA256',
    iterations: KDF_ITERATIONS,
    salt: bytesToHex(salt),
    iv: bytesToHex(iv),
    ciphertext: bytesToHex(ciphertext),
    exportedAt: payload.exportedAt,
  };
};

export const decryptBackup = async (
  password: string,
  file: EncryptedBackup
): Promise<BackupPayload> => {
  const key = deriveKey(password, hexToBytes(file.salt));
  const plaintext = gcm(key, hexToBytes(file.iv)).decrypt(hexToBytes(file.ciphertext));
  const parsed = JSON.parse(bytesToUtf8(plaintext));
  if (parsed?.app !== 'lumi' || !parsed.data) {
    throw new Error('This file is not a valid Lumi backup.');
  }
  return parsed;
};

export const exportEncryptedBackup = async (
  password: string
): Promise<{ uri: string }> => {
  const payload = await buildBackup();
  const encrypted = await encryptBackup(password, payload);
  const stamp = DateTime.now().toFormat('yyyy-LL-dd');
  const uri = await writeFile(
    `lumi-backup-${stamp}.lumi`,
    JSON.stringify(encrypted)
  );

  await Share.open({
    title: 'Encrypted Lumi backup',
    url: uri,
    type: 'application/octet-stream',
    filename: `lumi-backup-${stamp}.lumi`,
  });

  return { uri };
};

export const exportCsvFiles = async (): Promise<string[]> => {
  const payload = await buildBackup();
  const stamp = DateTime.now().toFormat('yyyy-LL-dd');
  const files = await Promise.all([
    writeFile(`lumi-tasks-${stamp}.csv`, tasksCsv(payload.data.tasks)),
    writeFile(`lumi-notes-${stamp}.csv`, memoriesCsv(payload.data.memories)),
    writeFile(`lumi-habits-${stamp}.csv`, habitsCsv(payload.data.habits)),
    writeFile(`lumi-reflections-${stamp}.csv`, reflectionsCsv(payload.data.reflections)),
  ]);

  await Share.open({
    title: 'Lumi CSV export',
    urls: files,
    type: 'text/csv',
  });

  return files;
};

export const importJsonBackup = async (password?: string): Promise<{
  canceled: boolean;
  encrypted?: boolean;
  counts?: { tasks: number; memories: number; habits: number; reflections: number; recurring: number };
}> => {
  const result = await DocumentPicker.getDocumentAsync({
    type: [
      'application/json',
      'text/json',
      'text/plain',
      'application/octet-stream',
      '*/*',
    ],
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return { canceled: true };
  }

  const contents = await FileSystem.readAsStringAsync(result.assets[0].uri);
  const parsed = JSON.parse(contents);

  let payload: BackupPayload;
  let encrypted = false;

  if (parsed?.encrypted) {
    if (!password) {
      throw new Error('This backup is encrypted. Enter its password and try again.');
    }
    payload = await decryptBackup(password, parsed as EncryptedBackup);
    encrypted = true;
  } else {
    if (parsed?.app !== 'lumi' || !parsed.data) {
      throw new Error('This file is not a valid Lumi backup.');
    }
    payload = parsed;
  }

  const counts = await db.importAll(payload.data, 'replace');
  await rescheduleImportedNotifications();
  return { canceled: false, encrypted, counts };
};

/**
 * After a restore, re-arm task and recurring notifications using the stable ids.
 */
export const rescheduleImportedNotifications = async (): Promise<void> => {
  const { tasks, recurring_reminders: recurring } = await db.exportAll();
  const now = DateTime.now();

  for (const task of tasks) {
    if (task.id && task.reminder_date) {
      const when = DateTime.fromISO(task.reminder_date);
      if (when.isValid && when > now) {
        await scheduleNotification(
          task.title,
          task.description ?? null,
          when,
          taskNotificationId(task.id)
        );
      }
    }
  }

  for (const reminder of recurring) {
    if (reminder.id && reminder.active !== false) {
      const when = DateTime.fromISO(reminder.next_occurrence);
      if (when.isValid && when > now) {
        await scheduleNotification(
          reminder.title,
          reminder.description ?? null,
          when,
          recurringNotificationId(reminder.id)
        );
      }
    }
  }
};
