import { DateTime } from 'luxon';
import type { Habit, Memory, Reflection, Task } from './database';

export type SearchScope = 'all' | 'tasks' | 'notes' | 'habits' | 'reflections';
export type DateRange = 'any' | 'today' | '7d' | '30d' | '90d';

export interface HighlightPart {
  text: string;
  match: boolean;
}

const INLINE_TAG_PATTERN = /(^|\s)#([A-Za-z0-9_\-\u0900-\u097F]+)/g;

export const normalizeTag = (tag: string): string =>
  tag.trim().replace(/^#+/, '').replace(/\s+/g, '-').toLowerCase();

export const parseTagInput = (input: string): string[] => {
  const tags = input
    .split(',')
    .map(normalizeTag)
    .filter(tag => tag.length > 0);
  return [...new Set(tags)];
};

export const extractInlineTags = (input: string): { text: string; tags: string[] } => {
  const tags = [...input.matchAll(INLINE_TAG_PATTERN)].map(match => normalizeTag(match[2]));
  const text = input
    .replace(INLINE_TAG_PATTERN, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return { text, tags: [...new Set(tags)] };
};

export const uniqueTags = (tags: string[]): string[] =>
  [...new Set(tags.map(normalizeTag).filter(Boolean))].sort((a, b) => a.localeCompare(b));

export const replaceTag = (tags: string[], from: string, to: string): string[] => {
  const target = normalizeTag(from);
  const replacement = normalizeTag(to);
  return uniqueTags(tags.map(tag => (normalizeTag(tag) === target ? replacement : tag)));
};

export const removeTag = (tags: string[], tag: string): string[] => {
  const target = normalizeTag(tag);
  return uniqueTags(tags.filter(item => normalizeTag(item) !== target));
};

export const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const splitHighlight = (text: string, term: string): HighlightPart[] => {
  const needle = term.trim();
  if (!text) return [];
  if (!needle) return [{ text, match: false }];

  const parts = text.split(new RegExp(`(${escapeRegExp(needle)})`, 'gi'));
  return parts
    .filter(part => part.length > 0)
    .map(part => ({ text: part, match: part.toLowerCase() === needle.toLowerCase() }));
};

export const matchesSearchTerm = (
  values: Array<string | null | undefined>,
  term: string
): boolean => {
  const needle = term.trim().toLowerCase();
  if (!needle) return true;
  return values.some(value => (value ?? '').toLowerCase().includes(needle));
};

export const matchesTags = (tags: string[] | undefined, selectedTags: string[]): boolean => {
  if (selectedTags.length === 0) return true;
  const normalized = new Set((tags ?? []).map(normalizeTag));
  return selectedTags.some(tag => normalized.has(normalizeTag(tag)));
};

export const matchesDateRange = (
  value: string | null | undefined,
  range: DateRange,
  now: DateTime = DateTime.now()
): boolean => {
  if (range === 'any') return true;
  if (!value) return false;

  const date = DateTime.fromISO(value);
  if (!date.isValid) return false;

  const days = range === 'today' ? 0 : range === '7d' ? 6 : range === '30d' ? 29 : 89;
  const start = now.minus({ days }).startOf('day');
  const end = now.endOf('day');
  return date >= start && date <= end;
};

export const taskSearchDate = (task: Task): string | null | undefined =>
  task.due_date || task.reminder_date || task.created_at;

export const noteSearchDate = (note: Memory): string | null | undefined =>
  note.date || note.created_at;

export const habitSearchDate = (habit: Habit): string | null | undefined => habit.created_at;

export const reflectionSearchDate = (
  reflection: Reflection
): string | null | undefined => reflection.date || reflection.created_at;
