jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));

const mockUpdateTask = jest.fn(async () => undefined);
const mockDeleteTask = jest.fn(async () => undefined);
const mockDeleteMemory = jest.fn(async () => undefined);

jest.mock('@/app/store/taskStore', () => ({
  useTaskStore: () => ({ updateTask: mockUpdateTask, deleteTask: mockDeleteTask }),
}));

jest.mock('@/app/store/memoryStore', () => ({
  useMemoryStore: () => ({ deleteMemory: mockDeleteMemory }),
}));

import { fireEvent, render } from '@testing-library/react-native';
import InfoContainer from '@/app/components/InfoContainer';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('InfoContainer', () => {
  it('renders a memory item', async () => {
    const { getByText } = await render(
      <InfoContainer
        items={[
          {
            id: 1,
            type: 'memory',
            title: 'Trip idea',
            text: 'Go to Ladakh',
            date: '2026-03-04',
          },
        ]}
      />
    );

    expect(getByText(/Trip idea/)).toBeTruthy();
  });

  it('renders a task item', async () => {
    const { getByText } = await render(
      <InfoContainer
        items={[{ id: 2, type: 'task', title: 'Ship the release', status: 'todo' }]}
      />
    );

    expect(getByText(/Ship the release/)).toBeTruthy();
  });

  it('toggles a task through the store', async () => {
    const { getByTestId } = await render(
      <InfoContainer items={[{ id: 2, type: 'task', title: 'Ship it', status: 'todo' }]} />
    );

    await fireEvent.press(getByTestId('toggle-item-2'));

    expect(mockUpdateTask).toHaveBeenCalledWith(2, { status: 'done' });
  });

  it('deletes a memory and hides it', async () => {
    const { getByTestId, queryByText } = await render(
      <InfoContainer items={[{ id: 3, type: 'memory', title: 'Delete me', date: '2026-03-04' }]} />
    );

    await fireEvent.press(getByTestId('delete-item-3'));

    expect(mockDeleteMemory).toHaveBeenCalledWith(3);
    expect(queryByText(/Delete me/)).toBeNull();
  });
});
