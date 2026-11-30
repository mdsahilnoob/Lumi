import { useRecentSearchStore } from '@/app/store/recentSearchStore';

describe('recentSearchStore', () => {
  beforeEach(() => {
    useRecentSearchStore.setState({ searches: [] });
  });

  it('stores trimmed, unique searches newest-first', () => {
    const store = useRecentSearchStore.getState();

    store.addSearch('  report ');
    store.addSearch('report');
    store.addSearch('milk');

    expect(useRecentSearchStore.getState().searches).toEqual(['milk', 'report']);
  });

  it('keeps only the five newest searches', () => {
    for (let index = 0; index < 7; index++) {
      useRecentSearchStore.getState().addSearch(`search ${index}`);
    }

    expect(useRecentSearchStore.getState().searches).toEqual([
      'search 6',
      'search 5',
      'search 4',
      'search 3',
      'search 2',
    ]);
  });

  it('clears all recent searches', () => {
    useRecentSearchStore.getState().addSearch('report');
    useRecentSearchStore.getState().clearSearches();

    expect(useRecentSearchStore.getState().searches).toEqual([]);
  });
});
