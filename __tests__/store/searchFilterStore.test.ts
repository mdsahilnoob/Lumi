import { useSearchFilterStore } from '@/app/store/searchFilterStore';

const base = {
  query: 'report',
  scope: 'tasks' as const,
  tags: ['work'],
  dateRange: '7d' as const,
};

describe('searchFilterStore', () => {
  beforeEach(() => {
    useSearchFilterStore.setState({ savedFilters: [] });
  });

  it('saves a filter and replaces an existing one with the same name', () => {
    const store = useSearchFilterStore.getState();

    store.saveFilter({ ...base, name: 'Work' });
    const first = useSearchFilterStore.getState().savedFilters[0];

    useSearchFilterStore.getState().saveFilter({
      ...base,
      name: 'work',
      query: 'quarterly',
    });

    const filters = useSearchFilterStore.getState().savedFilters;
    expect(filters).toHaveLength(1);
    expect(filters[0].id).toBe(first.id);
    expect(filters[0].query).toBe('quarterly');
  });

  it('deletes saved filters by id', () => {
    useSearchFilterStore.getState().saveFilter({ ...base, name: 'Keep' });
    useSearchFilterStore.getState().saveFilter({ ...base, name: 'Remove' });

    const remove = useSearchFilterStore
      .getState()
      .savedFilters.find(filter => filter.name === 'Remove')!;
    useSearchFilterStore.getState().deleteFilter(remove.id);

    expect(useSearchFilterStore.getState().savedFilters.map(f => f.name)).toEqual([
      'Keep',
    ]);
  });

  it('caps the saved list at twenty entries', () => {
    for (let index = 0; index < 22; index++) {
      useSearchFilterStore.getState().saveFilter({ ...base, name: `Filter ${index}` });
    }

    expect(useSearchFilterStore.getState().savedFilters).toHaveLength(20);
    expect(useSearchFilterStore.getState().savedFilters[0].name).toBe('Filter 21');
  });
});
