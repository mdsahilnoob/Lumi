import { useMemoryStore } from '@/app/store/memoryStore';
import { clientTools } from '@/utils/tools';
import type { Memory as DatabaseMemory } from '@/utils/database';

jest.mock('@/utils/tools', () => ({
  clientTools: {
    addMemory: jest.fn(),
    updateMemory: jest.fn(),
    deleteMemory: jest.fn(),
    getAllMemories: jest.fn(),
  },
}));

const tools = clientTools as unknown as {
  addMemory: jest.Mock;
  updateMemory: jest.Mock;
  deleteMemory: jest.Mock;
  getAllMemories: jest.Mock;
};

const dbMemory = (id: number, overrides: Partial<DatabaseMemory> = {}): DatabaseMemory & { id: number } => ({
  id,
  title: `Note ${id}`,
  content: 'body',
  date: '2026-03-01T10:00:00.000Z',
  tags: ['idea'],
  created_at: '2026-03-01T10:00:00.000Z',
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  useMemoryStore.setState({ memories: [] });
});

describe('useMemoryStore.refreshMemories', () => {
  it('maps database rows to typed memories', async () => {
    tools.getAllMemories.mockResolvedValue({
      success: true,
      memories: [dbMemory(1), dbMemory(2)],
    });

    await useMemoryStore.getState().refreshMemories();

    expect(useMemoryStore.getState().memories).toEqual([
      { ...dbMemory(1), type: 'memory' },
      { ...dbMemory(2), type: 'memory' },
    ]);
  });

  it('keeps the current notes when the query fails', async () => {
    const existing = { ...dbMemory(1), type: 'memory' as const };
    useMemoryStore.setState({ memories: [existing] });
    tools.getAllMemories.mockResolvedValue({ success: false, error: 'DB error' });

    await useMemoryStore.getState().refreshMemories();

    expect(useMemoryStore.getState().memories).toEqual([existing]);
  });
});

describe('useMemoryStore.addMemory', () => {
  it('appends the created note with a timestamp and type', async () => {
    tools.addMemory.mockResolvedValue({ success: true, id: 5 });

    await useMemoryStore.getState().addMemory({
      title: 'Shower thought',
      content: 'Ship smaller',
      tags: ['product'],
      created_at: '2026-03-01T10:00:00.000Z',
    });

    const [memory] = useMemoryStore.getState().memories;
    expect(memory).toEqual(
      expect.objectContaining({
        id: 5,
        title: 'Shower thought',
        content: 'Ship smaller',
        tags: ['product'],
        type: 'memory',
      })
    );
    expect(Date.parse(memory.date)).not.toBeNaN();
  });

  it('does not append when the insert fails', async () => {
    tools.addMemory.mockResolvedValue({ success: false, error: 'disk full' });

    await useMemoryStore.getState().addMemory({
      title: 'Nope',
      content: '',
      tags: [],
      created_at: '2026-03-01T10:00:00.000Z',
    });

    expect(useMemoryStore.getState().memories).toEqual([]);
  });
});

describe('useMemoryStore.updateMemory', () => {
  it('merges updates and refreshes the note date', async () => {
    useMemoryStore.setState({
      memories: [{ ...dbMemory(1), type: 'memory' }],
    });
    tools.updateMemory.mockResolvedValue({ success: true });

    await useMemoryStore.getState().updateMemory(1, { title: 'Renamed', content: 'new body' });

    const [memory] = useMemoryStore.getState().memories;
    expect(memory.title).toBe('Renamed');
    expect(memory.content).toBe('new body');
    expect(memory.date).not.toBe('2026-03-01T10:00:00.000Z');
  });

  it('sends the id as a string to the tool', async () => {
    useMemoryStore.setState({ memories: [{ ...dbMemory(3), type: 'memory' }] });
    tools.updateMemory.mockResolvedValue({ success: true });

    await useMemoryStore.getState().updateMemory(3, { title: 'x' });

    expect(tools.updateMemory).toHaveBeenCalledWith({ id: '3', title: 'x' });
  });

  it('keeps the note date when only pinning or archiving', async () => {
    useMemoryStore.setState({
      memories: [{ ...dbMemory(1), type: 'memory' }],
    });
    tools.updateMemory.mockResolvedValue({ success: true });

    await useMemoryStore.getState().updateMemory(1, { pinned: true, archived: true });

    const [memory] = useMemoryStore.getState().memories;
    expect(memory.date).toBe('2026-03-01T10:00:00.000Z');
    expect(memory).toEqual(expect.objectContaining({ pinned: true, archived: true }));
  });
});

describe('useMemoryStore.deleteMemory', () => {
  it('removes the note from state', async () => {
    useMemoryStore.setState({
      memories: [
        { ...dbMemory(1), type: 'memory' },
        { ...dbMemory(2), type: 'memory' },
      ],
    });
    tools.deleteMemory.mockResolvedValue({ success: true });

    await useMemoryStore.getState().deleteMemory(1);

    expect(useMemoryStore.getState().memories.map(m => m.id)).toEqual([2]);
    expect(tools.deleteMemory).toHaveBeenCalledWith({ id: '1' });
  });

  it('keeps the note when deletion fails', async () => {
    useMemoryStore.setState({ memories: [{ ...dbMemory(1), type: 'memory' }] });
    tools.deleteMemory.mockResolvedValue({ success: false });

    await useMemoryStore.getState().deleteMemory(1);

    expect(useMemoryStore.getState().memories).toHaveLength(1);
  });
});
