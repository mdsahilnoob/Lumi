import { useHabitStore, PASTEL_COLORS } from '@/app/store/habitStore';
import { clientTools } from '@/utils/tools';
import type { Habit } from '@/utils/database';

jest.mock('@/utils/tools', () => ({
  clientTools: {
    getAllHabits: jest.fn(),
    getArchivedHabits: jest.fn(),
    updateHabit: jest.fn(),
    addHabit: jest.fn(),
    deleteHabit: jest.fn(),
  },
}));

const tools = clientTools as unknown as {
  getAllHabits: jest.Mock;
  getArchivedHabits: jest.Mock;
  updateHabit: jest.Mock;
  addHabit: jest.Mock;
  deleteHabit: jest.Mock;
};

const makeHabit = (id: number, overrides: Partial<Habit> = {}): Habit => ({
  id,
  title: `Habit ${id}`,
  completions: {},
  color: '#ffffff',
  archived: false,
  position: id,
  created_at: '2026-03-01T10:00:00.000Z',
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  useHabitStore.setState({ habits: [], archivedHabits: [] });
});

describe('useHabitStore.refreshHabits', () => {
  it('stores the habits returned by the database', async () => {
    const habits = [makeHabit(1), makeHabit(2)];
    tools.getAllHabits.mockResolvedValue({ success: true, habits });

    await useHabitStore.getState().refreshHabits();

    expect(useHabitStore.getState().habits).toEqual(habits);
  });

  it('keeps the current list when the query fails', async () => {
    const existing = makeHabit(1);
    useHabitStore.setState({ habits: [existing], archivedHabits: [] });
    tools.getAllHabits.mockResolvedValue({ success: false, error: 'DB error' });

    await useHabitStore.getState().refreshHabits();

    expect(useHabitStore.getState().habits).toEqual([existing]);
  });
});

describe('useHabitStore.updateHabitProgress', () => {
  it('toggles a missing completion on', async () => {
    const habit = makeHabit(1);
    useHabitStore.setState({ habits: [habit], archivedHabits: [] });
    tools.getAllHabits.mockResolvedValue({ success: true, habits: [habit] });
    tools.updateHabit.mockResolvedValue({ success: true });

    await useHabitStore.getState().updateHabitProgress('1', '2026-03-04');

    expect(tools.updateHabit).toHaveBeenCalledWith({
      id: '1',
      completions: { '2026-03-04': true },
    });
    expect(useHabitStore.getState().habits[0].completions).toEqual({ '2026-03-04': true });
  });

  it('toggles an existing completion off', async () => {
    const habit = makeHabit(1, { completions: { '2026-03-04': true } });
    useHabitStore.setState({ habits: [habit], archivedHabits: [] });
    tools.getAllHabits.mockResolvedValue({ success: true, habits: [habit] });
    tools.updateHabit.mockResolvedValue({ success: true });

    await useHabitStore.getState().updateHabitProgress('1', '2026-03-04');

    expect(tools.updateHabit).toHaveBeenCalledWith({
      id: '1',
      completions: { '2026-03-04': false },
    });
    expect(useHabitStore.getState().habits[0].completions).toEqual({ '2026-03-04': false });
  });

  it('does not write when the habit no longer exists', async () => {
    tools.getAllHabits.mockResolvedValue({ success: true, habits: [] });

    await useHabitStore.getState().updateHabitProgress('99', '2026-03-04');

    expect(tools.updateHabit).not.toHaveBeenCalled();
  });

  it('does not update local state when the write fails', async () => {
    const habit = makeHabit(1);
    tools.getAllHabits.mockResolvedValue({ success: true, habits: [habit] });
    tools.updateHabit.mockResolvedValue({ success: false, error: 'write failed' });
    useHabitStore.setState({ habits: [habit], archivedHabits: [] });

    await useHabitStore.getState().updateHabitProgress('1', '2026-03-04');

    expect(useHabitStore.getState().habits[0].completions).toEqual({});
  });
});

describe('useHabitStore.addHabit', () => {
  it('uses the supplied colour and appends the new habit', async () => {
    tools.addHabit.mockResolvedValue({ success: true, id: 7 });

    await useHabitStore.getState().addHabit('Read', '#123456');

    expect(tools.addHabit).toHaveBeenCalledWith({ title: 'Read', color: '#123456' });
    expect(useHabitStore.getState().habits).toEqual([
      expect.objectContaining({ id: 7, title: 'Read', color: '#123456', completions: {} }),
    ]);
  });

  it('picks a pastel colour when none is given', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    tools.addHabit.mockResolvedValue({ success: true, id: 8 });

    await useHabitStore.getState().addHabit('Stretch');

    expect(tools.addHabit).toHaveBeenCalledWith({
      title: 'Stretch',
      color: PASTEL_COLORS[0],
    });
  });

  it('does nothing when the insert fails', async () => {
    tools.addHabit.mockResolvedValue({ success: false, error: 'DB error' });

    await useHabitStore.getState().addHabit('Read');

    expect(useHabitStore.getState().habits).toEqual([]);
  });
});

describe('useHabitStore.archive / unarchive / delete', () => {
  it('removes an archived habit from the active list', async () => {
    useHabitStore.setState({ habits: [makeHabit(1), makeHabit(2)], archivedHabits: [] });
    tools.updateHabit.mockResolvedValue({ success: true });

    await useHabitStore.getState().archiveHabit('1');

    expect(tools.updateHabit).toHaveBeenCalledWith({ id: '1', archived: true });
    expect(useHabitStore.getState().habits.map(h => h.id)).toEqual([2]);
  });

  it('refreshes both lists when a habit is restored', async () => {
    tools.updateHabit.mockResolvedValue({ success: true });
    tools.getAllHabits.mockResolvedValue({ success: true, habits: [makeHabit(1)] });
    tools.getArchivedHabits.mockResolvedValue({ success: true, habits: [] });

    await useHabitStore.getState().unarchiveHabit('1');

    expect(useHabitStore.getState().habits.map(h => h.id)).toEqual([1]);
    expect(useHabitStore.getState().archivedHabits).toEqual([]);
  });

  it('removes a deleted habit', async () => {
    useHabitStore.setState({ habits: [makeHabit(1), makeHabit(2)], archivedHabits: [] });
    tools.deleteHabit.mockResolvedValue({ success: true });

    await useHabitStore.getState().deleteHabit('1');

    expect(useHabitStore.getState().habits.map(h => h.id)).toEqual([2]);
  });
});

describe('useHabitStore.reorderHabits', () => {
  it('persists a zero-based position for every habit, then refreshes', async () => {
    const habits = [makeHabit(1), makeHabit(2), makeHabit(3)];
    useHabitStore.setState({ habits, archivedHabits: [] });
    tools.updateHabit.mockResolvedValue({ success: true });
    tools.getAllHabits.mockResolvedValue({ success: true, habits });

    await useHabitStore.getState().reorderHabits(habits);

    expect(tools.updateHabit).toHaveBeenNthCalledWith(1, { id: '1', position: 0 });
    expect(tools.updateHabit).toHaveBeenNthCalledWith(2, { id: '2', position: 1 });
    expect(tools.updateHabit).toHaveBeenNthCalledWith(3, { id: '3', position: 2 });
    expect(tools.getAllHabits).toHaveBeenCalledTimes(1);
  });
});

describe('useHabitStore date helpers', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    // Wednesday, 4 March 2026, 10:00 IST
    jest.setSystemTime(new Date('2026-03-04T10:00:00+05:30'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns Monday→Sunday booleans for the current week', () => {
    const habit = makeHabit(1, {
      completions: { '2026-03-02': true, '2026-03-04': true },
    });

    expect(useHabitStore.getState().getWeekProgress(habit)).toEqual([
      true,
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
  });

  it('returns every day of a leap February', () => {
    const { dates, monthLabel } = useHabitStore.getState().getMonthData(makeHabit(1), 2024, 2);

    expect(dates).toHaveLength(29);
    expect(dates[0]).toBe('2024-02-01');
    expect(dates[28]).toBe('2024-02-29');
    expect(monthLabel).toBe('February 2024');
  });

  it('returns 31 days for a long month', () => {
    const { dates } = useHabitStore.getState().getMonthData(makeHabit(1), 2026, 1);

    expect(dates).toHaveLength(31);
    expect(dates[30]).toBe('2026-01-31');
  });
});
