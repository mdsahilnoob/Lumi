jest.mock('@/utils/widgetData', () => ({
  updateTodayWidget: jest.fn(async () => undefined),
}));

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
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import TasksScreen from '@/app/tasks';
import { useTaskStore } from '@/app/store/taskStore';
import { useRecurringStore } from '@/app/store/recurringStore';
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
  created_at: '2026-03-01T10:00:00.000Z',
  due_date: '2026-03-02T10:00:00.000Z',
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
    updateTask: jest.fn(async (id, updates) => {
      useTaskStore.setState(state => ({
        tasks: state.tasks.map(item =>
          item.id === id ? { ...item, ...updates } : item
        ),
      }));
    }),
    refreshTasks: jest.fn(async () => undefined),
  });
  useRecurringStore.setState({
    reminders: [],
    error: null,
    refreshReminders: jest.fn(async () => undefined),
  });
});

describe('task tags', () => {
  it('shows task tags and filters the list by a selected tag', async () => {
    const { findByText, getByText, queryByText } = await render(wrap(<TasksScreen />));

    expect(await findByText('#work')).toBeTruthy();
    expect(await findByText('#home')).toBeTruthy();

    fireEvent.press(getByText('work'));

    await waitFor(() => {
      expect(queryByText('Buy milk')).toBeNull();
    });
    expect(await findByText('Work report')).toBeTruthy();
  });

  it('moves a pinned task into the pinned section', async () => {
    const { findByText, getByLabelText } = await render(wrap(<TasksScreen />));

    fireEvent.press(await getByLabelText('Pin Work report'));

    expect(await findByText('Pinned')).toBeTruthy();
    expect(useTaskStore.getState().tasks.find(task => task.id === 1)?.pinned).toBe(true);
  });
});
