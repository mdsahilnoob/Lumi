import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface RecentSearchState {
  searches: string[];
  addSearch: (query: string) => void;
  clearSearches: () => void;
}

export const useRecentSearchStore = create<RecentSearchState>()(
  persist(
    set => ({
      searches: [],
      addSearch: query =>
        set(state => {
          const value = query.trim();
          if (!value) return state;
          return {
            searches: [
              value,
              ...state.searches.filter(item => item.toLowerCase() !== value.toLowerCase()),
            ].slice(0, 5),
          };
        }),
      clearSearches: () => set({ searches: [] }),
    }),
    {
      name: 'recent-searches-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
