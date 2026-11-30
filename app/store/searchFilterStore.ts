import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { DateRange, SearchScope } from '@/utils/search';

export interface SavedSearch {
  id: string;
  name: string;
  query: string;
  scope: SearchScope;
  tags: string[];
  dateRange: DateRange;
  createdAt: string;
}

export type NewSavedSearch = Omit<SavedSearch, 'id' | 'createdAt'>;

interface SearchFilterState {
  savedFilters: SavedSearch[];
  saveFilter: (filter: NewSavedSearch) => void;
  deleteFilter: (id: string) => void;
  clearSavedFilters: () => void;
}

const makeId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const useSearchFilterStore = create<SearchFilterState>()(
  persist(
    set => ({
      savedFilters: [],

      saveFilter: filter =>
        set(state => {
          const name = filter.name.trim() || 'Untitled filter';
          const existing = state.savedFilters.find(
            item => item.name.toLowerCase() === name.toLowerCase()
          );
          const entry: SavedSearch = {
            ...filter,
            name,
            id: existing?.id ?? makeId(),
            createdAt: new Date().toISOString(),
          };
          const savedFilters = [
            entry,
            ...state.savedFilters.filter(item => item.id !== entry.id),
          ].slice(0, 20);
          return { savedFilters };
        }),

      deleteFilter: id =>
        set(state => ({
          savedFilters: state.savedFilters.filter(item => item.id !== id),
        })),

      clearSavedFilters: () => set({ savedFilters: [] }),
    }),
    {
      name: 'search-filters-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
