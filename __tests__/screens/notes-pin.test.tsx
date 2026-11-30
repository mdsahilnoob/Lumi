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

import NotesScreen from '@/app/notes';
import { useMemoryStore, type Memory } from '@/app/store/memoryStore';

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

const note = (overrides: Partial<Memory>): Memory => ({
  id: 1,
  type: 'memory',
  title: 'Note',
  content: 'Body',
  date: '2026-03-01T10:00:00.000Z',
  tags: ['general'],
  created_at: '2026-03-01T10:00:00.000Z',
  pinned: false,
  archived: false,
  ...overrides,
});

beforeEach(() => {
  useMemoryStore.setState({
    memories: [
      note({ id: 1, title: 'Pinned note', pinned: true }),
      note({ id: 2, title: 'Active note' }),
      note({ id: 3, title: 'Archived note', archived: true }),
    ],
    updateMemory: jest.fn(async (id, updates) => {
      useMemoryStore.setState(state => ({
        memories: state.memories.map(memory =>
          memory.id === id ? { ...memory, ...updates } : memory
        ),
      }));
    }),
    refreshMemories: jest.fn(async () => undefined),
  });
});

describe('note pin and archive', () => {
  it('hides archived notes until the archived view is selected', async () => {
    const { getByText, queryByText, findByText } = await render(wrap(<NotesScreen />));

    expect(getByText('Pinned note')).toBeTruthy();
    expect(getByText('Active note')).toBeTruthy();
    expect(queryByText('Archived note')).toBeNull();

    fireEvent.press(getByText('Archived'));

    expect(await findByText('Archived note')).toBeTruthy();
  });

  it('archives a note from its card', async () => {
    const { getByLabelText, queryByText } = await render(wrap(<NotesScreen />));

    fireEvent.press(getByLabelText('Archive Active note'));

    await waitFor(() => {
      expect(queryByText('Active note')).toBeNull();
    });
    expect(useMemoryStore.getState().memories.find(memory => memory.id === 2)?.archived).toBe(
      true
    );
  });
});
