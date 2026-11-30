import { DateTime } from 'luxon';
import { backupAgeDays, isBackupDue } from '@/utils/backupHealth';

const NOW = DateTime.fromISO('2026-12-01T10:00:00', { zone: 'Asia/Kolkata' });

describe('backup health', () => {
  it('counts whole calendar days since the last backup', () => {
    expect(backupAgeDays('2026-12-01T01:00:00', NOW)).toBe(0);
    expect(backupAgeDays('2026-11-30T23:00:00', NOW)).toBe(1);
    expect(backupAgeDays('2026-11-24T09:00:00', NOW)).toBe(7);
    expect(backupAgeDays(null, NOW)).toBeNull();
    expect(backupAgeDays('not-a-date', NOW)).toBeNull();
  });

  it('is due when there is no backup or the backup is a week old', () => {
    expect(isBackupDue(null, NOW)).toBe(true);
    expect(isBackupDue('2026-11-29T09:00:00', NOW)).toBe(false);
    expect(isBackupDue('2026-11-24T09:00:00', NOW)).toBe(true);
    expect(isBackupDue('2026-11-24T09:00:00', NOW, 10)).toBe(false);
  });
});
