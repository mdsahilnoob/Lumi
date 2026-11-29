const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  setParams: jest.fn(),
};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useNavigation: () => ({ setOptions: jest.fn(), addListener: jest.fn(() => jest.fn()) }),
  useLocalSearchParams: () => ({}),
  useFocusEffect: jest.fn(),
  useSegments: () => [],
  Link: ({ children }: any) => children,
  Slot: () => null,
}));

jest.mock('@/utils/widgetData', () => ({
  updateTodayWidget: jest.fn(async () => undefined),
}));

import React from 'react';
import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import HomeScreen from '@/app/index';
import NotesScreen from '@/app/notes';
import ReflectionsScreen from '@/app/reflections';
import TasksScreen from '@/app/tasks';
import SettingsScreen from '@/app/settings';
import { useLanguageStore } from '@/app/store/languageStore';
import { useUserStore } from '@/app/store/userStore';
import { useTaskStore } from '@/app/store/taskStore';
import { useHabitStore } from '@/app/store/habitStore';
import { useMemoryStore } from '@/app/store/memoryStore';
import { useReflectionStore } from '@/app/store/reflectionStore';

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
  useLanguageStore.setState({ language: 'hi' });
  useUserStore.setState({
    username: 'Ada',
    hasCompletedOnboarding: true,
    isLoading: false,
    reflectionRemindersEnabled: true,
  });
  useTaskStore.setState({ tasks: [], error: null });
  useHabitStore.setState({ habits: [], archivedHabits: [] });
  useMemoryStore.setState({ memories: [] });
  useReflectionStore.setState({ reflections: [] });
});

afterAll(() => {
  useLanguageStore.setState({ language: 'en' });
});

describe('Hindi screen rendering', () => {
  it('translates Home and navigation cards', async () => {
    const { getByText } = await render(wrap(<HomeScreen />));

    expect(getByText('नमस्ते Ada')).toBeTruthy();
    expect(getByText('कार्य')).toBeTruthy();
    expect(getByText('नोट्स')).toBeTruthy();
  });

  it('translates the Notes screen', async () => {
    const { getByText } = await render(wrap(<NotesScreen />));

    expect(getByText('नोट्स')).toBeTruthy();
    expect(getByText('हर विचार, सहेजा हुआ')).toBeTruthy();
  });

  it('translates the Reflections screen', async () => {
    const { getByText } = await render(wrap(<ReflectionsScreen />));

    expect(getByText('विचार')).toBeTruthy();
    expect(getByText('अपने लिए एक शांत पल')).toBeTruthy();
  });

  it('translates the Tasks screen header', async () => {
    const { getByText } = await render(wrap(<TasksScreen />));

    expect(getByText('कार्य')).toBeTruthy();
  });

  it('translates Settings sections and the language picker', async () => {
    const { getByText } = await render(wrap(<SettingsScreen />));

    expect(getByText('सेटिंग्स')).toBeTruthy();
    expect(getByText('थीम')).toBeTruthy();
    expect(getByText('भाषा')).toBeTruthy();
  });
});
