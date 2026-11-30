jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    setParams: jest.fn(),
  }),
  useNavigation: () => ({ setOptions: jest.fn(), addListener: jest.fn(() => jest.fn()) }),
  useLocalSearchParams: () => ({}),
  useFocusEffect: jest.fn(),
  useSegments: () => [],
  Link: ({ children }: any) => children,
  Slot: () => null,
}));

import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import SearchScreen from '@/app/search';
import { useTaskStore } from '@/app/store/taskStore';
import { useMemoryStore } from '@/app/store/memoryStore';
import { useHabitStore } from '@/app/store/habitStore';
import { useReflectionStore } from '@/app/store/reflectionStore';
import { useSearchFilterStore } from '@/app/store/searchFilterStore';
import { useRecentSearchStore } from '@/app/store/recentSearchStore';
import type { Task } from '@/utils/database';

const wrap = (element: React.ReactElement) =>
  React.createElement(
    GestureHandlerRootView,
    { style: { flex: 1 } },
    React.createElement(
      SafeAreaProvider,
      {
        initialMetrics: {
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        },
      },
      element
    )
  );

const task = (overrides: Partial<Task>): Task & { type: 'task' } => ({
  id: 1,
  title: 'Work report',
  status: 'todo',
  created_at: new Date().toISOString(),
  tags: ['work'],
  type: 'task',
  ...overrides,
});

beforeEach(() => {
  useTaskStore.setState({
    tasks: [
      task({ id: 1, title: 'Work report', tags: ['work'] }),
      task({ id: 2, title: 'Buy milk', tags: ['home'] }),
    ],
    error: null,
    refreshTasks: jest.fn(async () => undefined),
  });
  useMemoryStore.setState({
    memories: [
      {
        id: 1,
        type: 'memory',
        title: 'Quarterly planning',
        content: 'Report outline and budget',
        date: new Date().toISOString(),
        tags: ['work'],
        created_at: new Date().toISOString(),
      },
    ],
    refreshMemories: jest.fn(async () => undefined),
  });
  useHabitStore.setState({
    habits: [],
    archivedHabits: [],
    refreshHabits: jest.fn(async () => undefined),
  });
  useReflectionStore.setState({
    reflections: [],
    refreshReflections: jest.fn(async () => undefined),
  });
  useSearchFilterStore.setState({ savedFilters: [] });
  useRecentSearchStore.setState({ searches: [] });
});

describe('search filters', () => {
  it('filters tasks and notes by the typed term', async () => {
    const { getByPlaceholderText, findByText, queryByText } = await render(
      wrap(<SearchScreen />)
    );

    fireEvent.changeText(
      getByPlaceholderText('Search tasks, notes, habits, reflections…'),
      'report'
    );

    expect(await findByText('Work report')).toBeTruthy();
    expect(await findByText('Quarterly planning')).toBeTruthy();
    expect(queryByText('Buy milk')).toBeNull();
  });

  it('filters by a selected tag when the query is empty', async () => {
    const { getByTestId, findByText, queryByText } = await render(
      wrap(<SearchScreen />)
    );

    fireEvent.press(getByTestId('search-tag-home'));

    expect(await findByText('Buy milk')).toBeTruthy();
    expect(queryByText('Work report')).toBeNull();
  });

  it('applies a saved filter from the saved-filter row', async () => {
    useSearchFilterStore.setState({
      savedFilters: [
        {
          id: 'saved-1',
          name: 'Home tasks',
          query: '',
          scope: 'tasks',
          tags: ['home'],
          dateRange: 'any',
          createdAt: new Date().toISOString(),
        },
      ],
    });

    const { getByText, findByText, queryByText } = await render(
      wrap(<SearchScreen />)
    );

    fireEvent.press(getByText('Home tasks'));

    expect(await findByText('Buy milk')).toBeTruthy();
    expect(queryByText('Work report')).toBeNull();
  });

  it('records submitted searches and offers them when the query is cleared', async () => {
    const { getByPlaceholderText, findByText } = await render(wrap(<SearchScreen />));

    const input = getByPlaceholderText('Search tasks, notes, habits, reflections…');
    fireEvent.changeText(input, 'report');
    fireEvent(input, 'submitEditing', { nativeEvent: { text: 'report' } });
    fireEvent.changeText(input, '');

    expect(await findByText('Recent searches')).toBeTruthy();
    expect(useRecentSearchStore.getState().searches).toEqual(['report']);
  });
});
