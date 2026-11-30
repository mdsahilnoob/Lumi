import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type TextScale = 1 | 1.15 | 1.3;

interface AppearanceState {
  compactMode: boolean;
  textScale: TextScale;
  setCompactMode: (value: boolean) => void;
  setTextScale: (value: TextScale) => void;
}

export const useAppearanceStore = create<AppearanceState>()(
  persist(
    set => ({
      compactMode: false,
      textScale: 1,
      setCompactMode: value => set({ compactMode: value }),
      setTextScale: value => set({ textScale: value }),
    }),
    {
      name: 'appearance-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
