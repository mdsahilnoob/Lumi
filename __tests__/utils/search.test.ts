import { DateTime } from 'luxon';
import {
  extractInlineTags,
  matchesDateRange,
  matchesSearchTerm,
  matchesTags,
  normalizeTag,
  parseTagInput,
  removeTag,
  replaceTag,
  splitHighlight,
  taskSearchDate,
  uniqueTags,
} from '@/utils/search';

const NOW = DateTime.fromISO('2026-03-04T10:00:00', { zone: 'Asia/Kolkata' });

describe('tag helpers', () => {
  it('normalizes tag input from commas, hashes and whitespace', () => {
    expect(parseTagInput(' Work, #Home, work , , ')).toEqual(['work', 'home']);
    expect(normalizeTag('  #Deep Work ')).toBe('deep-work');
    expect(uniqueTags(['b', 'A', 'b', '#a'])).toEqual(['a', 'b']);
  });

  it('extracts inline #tags and removes them from the title text', () => {
    expect(extractInlineTags('Call mom tomorrow #family #Work')).toEqual({
      text: 'Call mom tomorrow',
      tags: ['family', 'work'],
    });
    expect(extractInlineTags('#onlytag')).toEqual({ text: '', tags: ['onlytag'] });
    expect(extractInlineTags('No tags here')).toEqual({
      text: 'No tags here',
      tags: [],
    });
  });

  it('matches any selected tag and passes when no tag is selected', () => {
    expect(matchesTags(['work', 'urgent'], [])).toBe(true);
    expect(matchesTags(['work'], ['urgent', 'work'])).toBe(true);
    expect(matchesTags(['personal'], ['work'])).toBe(false);
    expect(matchesTags(undefined, ['work'])).toBe(false);
  });

  it('renames, merges and removes tags without duplicates', () => {
    expect(replaceTag(['work', 'old'], 'old', 'new')).toEqual(['new', 'work']);
    expect(replaceTag(['work', 'old'], 'old', 'work')).toEqual(['work']);
    expect(removeTag(['work', 'personal'], 'WORK')).toEqual(['personal']);
  });
});

describe('highlight helpers', () => {
  it('splits text into matched and unmatched parts case-insensitively', () => {
    expect(splitHighlight('Plan the plan', 'plan')).toEqual([
      { text: 'Plan', match: true },
      { text: ' the ', match: false },
      { text: 'plan', match: true },
    ]);
  });

  it('treats regex characters as literal text', () => {
    expect(splitHighlight('a+b and a+b', 'a+b')).toEqual([
      { text: 'a+b', match: true },
      { text: ' and ', match: false },
      { text: 'a+b', match: true },
    ]);
  });

  it('returns the whole string when the term is empty', () => {
    expect(splitHighlight('Anything', '  ')).toEqual([
      { text: 'Anything', match: false },
    ]);
  });
});

describe('search matching', () => {
  it('searches every supplied field', () => {
    expect(matchesSearchTerm(['Work report', null, 'quarterly'], 'quarter')).toBe(true);
    expect(matchesSearchTerm(['Work report'], 'missing')).toBe(false);
    expect(matchesSearchTerm(['Anything'], '')).toBe(true);
  });

  it('respects inclusive day ranges and rejects future or missing dates', () => {
    expect(matchesDateRange('2026-03-04T08:00:00', 'today', NOW)).toBe(true);
    expect(matchesDateRange('2026-03-03T23:59:00', 'today', NOW)).toBe(false);
    expect(matchesDateRange('2026-02-26T09:00:00', '7d', NOW)).toBe(true);
    expect(matchesDateRange('2026-01-01T09:00:00', '7d', NOW)).toBe(false);
    expect(matchesDateRange('2026-03-05T09:00:00', '30d', NOW)).toBe(false);
    expect(matchesDateRange(undefined, 'any', NOW)).toBe(true);
    expect(matchesDateRange(undefined, '30d', NOW)).toBe(false);
  });

  it('uses due date, then reminder date, then creation date for tasks', () => {
    const base = { title: 'Task', status: 'todo' as const, created_at: '2026-03-01' };
    expect(taskSearchDate({ ...base, due_date: '2026-03-02' })).toBe('2026-03-02');
    expect(taskSearchDate({ ...base, reminder_date: '2026-03-03' })).toBe('2026-03-03');
    expect(taskSearchDate(base)).toBe('2026-03-01');
  });
});
