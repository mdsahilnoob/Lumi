jest.mock('@/utils/widgetData', () => ({
  updateTodayWidget: jest.fn(async () => undefined),
}));

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  setParams: jest.fn(),
};

let mockParams: Record<string, string> = {};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useNavigation: () => ({ setOptions: jest.fn(), addListener: jest.fn(() => jest.fn()) }),
  useLocalSearchParams: () => mockParams,
  useFocusEffect: jest.fn(),
  useSegments: () => [],
  Link: ({ children }: any) => children,
  Slot: () => null,
}));

import React from 'react';
import { render } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HomeScreen from '@/app/index';
import TasksScreen from '@/app/tasks';
import HabitsScreen from '@/app/habits';
import NotesScreen from '@/app/notes';
import ReflectionsScreen from '@/app/reflections';
import SettingsScreen from '@/app/settings';
import TaskHistoryScreen from '@/app/task-history';
import HabitsAnalysisScreen from '@/app/habits-analysis';
import ReflectionWallScreen from '@/app/reflection-wall';
import NewHabitScreen from '@/app/habits/new';
import DetailsScreen from '@/app/details';
import HabitDetailScreen from '@/app/habit/[id]';
import ReflectionDetailScreen from '@/app/reflection/[id]';
import SearchScreen from '@/app/search';
import WeeklyReviewScreen from '@/app/weekly-review';
import BackupScreen from '@/app/backup';
import QuickCaptureScreen from '@/app/quick-capture';
import TagsScreen from '@/app/tags';

import { useUserStore } from '@/app/store/userStore';
import { useTaskStore } from '@/app/store/taskStore';
import { useMemoryStore } from '@/app/store/memoryStore';
import { useHabitStore } from '@/app/store/habitStore';
import { useReflectionStore } from '@/app/store/reflectionStore';
import { useRecurringStore } from '@/app/store/recurringStore';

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

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};

  useUserStore.setState({
    username: 'Ada',
    hasCompletedOnboarding: true,
    isLoading: false,
    reflectionRemindersEnabled: true,
  });
  useTaskStore.setState({ tasks: [], error: null });
  useMemoryStore.setState({ memories: [] });
  useHabitStore.setState({ habits: [], archivedHabits: [] });
  useReflectionStore.setState({ reflections: [] });
  useRecurringStore.setState({ reminders: [], error: null });
});

describe('route smoke tests', () => {
  it('renders the home screen', async () => {
    const { getByText } = await render(wrap(<HomeScreen />));

    expect(getByText(/Hello Ada/)).toBeTruthy();
  });

  it('renders the tasks screen', async () => {
    const { toJSON } = await render(wrap(<TasksScreen />));

    expect(toJSON()).toBeTruthy();
  });

  it('renders the habits screen', async () => {
    const { toJSON } = await render(wrap(<HabitsScreen />));

    expect(toJSON()).toBeTruthy();
  });

  it('renders the notes screen', async () => {
    const { toJSON } = await render(wrap(<NotesScreen />));

    expect(toJSON()).toBeTruthy();
  });

  it('renders the reflections screen', async () => {
    const { toJSON } = await render(wrap(<ReflectionsScreen />));

    expect(toJSON()).toBeTruthy();
  });

  it('renders the settings screen', async () => {
    const { getByText } = await render(wrap(<SettingsScreen />));

    expect(getByText('Settings')).toBeTruthy();
    expect(getByText('Text size')).toBeTruthy();
    expect(getByText('Compact mode')).toBeTruthy();
    expect(getByText('Manage tags')).toBeTruthy();
  });

  it('renders task history', async () => {
    const { getByText } = await render(wrap(<TaskHistoryScreen />));

    expect(getByText('No Task History')).toBeTruthy();
  });

  it('renders habits analysis', async () => {
    const { toJSON } = await render(wrap(<HabitsAnalysisScreen />));

    expect(toJSON()).toBeTruthy();
  });

  it('renders the reflection wall', async () => {
    const { toJSON } = await render(wrap(<ReflectionWallScreen />));

    expect(toJSON()).toBeTruthy();
  });

  it('renders the new-habit form', async () => {
    const { toJSON } = await render(wrap(<NewHabitScreen />));

    expect(toJSON()).toBeTruthy();
  });

  it('renders note details from route params', async () => {
    mockParams = {
      item: JSON.stringify({
        id: 1,
        type: 'memory',
        title: 'Trip idea',
        content: 'Go to Ladakh',
        tags: ['travel'],
        date: '2026-03-04',
      }),
    };

    const { toJSON } = await render(wrap(<DetailsScreen />));

    expect(toJSON()).toBeTruthy();
  });

  it('renders nothing for an unknown habit id', async () => {
    mockParams = { id: '999' };

    const { toJSON } = await render(<HabitDetailScreen />);

    expect(toJSON()).toBeNull();
  });

  it('shows the reflection not-found state', async () => {
    mockParams = { id: '999' };

    const { getByText } = await render(wrap(<ReflectionDetailScreen />));

    expect(getByText('Reflection not found')).toBeTruthy();
  });

  it('renders search', async () => {
    const { getByText } = await render(wrap(<SearchScreen />));

    expect(getByText('Search')).toBeTruthy();
    expect(getByText('Search everything')).toBeTruthy();
  });

  it('renders the weekly review', async () => {
    const { getByText } = await render(wrap(<WeeklyReviewScreen />));

    expect(getByText('Weekly review')).toBeTruthy();
    expect(getByText('This week')).toBeTruthy();
  });

  it('renders backup and restore', async () => {
    const { getByText } = await render(wrap(<BackupScreen />));

    expect(getByText('Backup & restore')).toBeTruthy();
    expect(getByText('Backup health')).toBeTruthy();
    expect(getByText('Export JSON')).toBeTruthy();
    expect(getByText('Import backup')).toBeTruthy();
  });

  it('renders quick capture', async () => {
    const { getByText, getByPlaceholderText } = await render(wrap(<QuickCaptureScreen />));

    expect(getByText('Quick capture')).toBeTruthy();
    expect(getByPlaceholderText('Call mom tomorrow at 5pm')).toBeTruthy();
  });

  it('renders the tag manager', async () => {
    const { getByText } = await render(wrap(<TagsScreen />));

    expect(getByText('Tags')).toBeTruthy();
    expect(getByText('No tags yet')).toBeTruthy();
  });
});
