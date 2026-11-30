import AsyncStorage from '@react-native-async-storage/async-storage';
import { DateTime } from 'luxon';

const LAST_BACKUP_KEY = 'lumi:last-backup-at';
export const BACKUP_REMINDER_DAYS = 7;

export const getLastBackupAt = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
};

export const markBackupCompleted = async (at: string = new Date().toISOString()): Promise<void> => {
  await AsyncStorage.setItem(LAST_BACKUP_KEY, at);
};

export const backupAgeDays = (
  lastBackupAt: string | null | undefined,
  now: DateTime = DateTime.now()
): number | null => {
  if (!lastBackupAt) return null;
  const date = DateTime.fromISO(lastBackupAt);
  if (!date.isValid) return null;
  return Math.max(0, Math.floor(now.startOf('day').diff(date.startOf('day'), 'days').days));
};

export const isBackupDue = (
  lastBackupAt: string | null | undefined,
  now: DateTime = DateTime.now(),
  thresholdDays: number = BACKUP_REMINDER_DAYS
): boolean => {
  const age = backupAgeDays(lastBackupAt, now);
  return age === null || age >= thresholdDays;
};
