import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Accent = 'neutral' | 'blue' | 'emerald' | 'rose' | 'amber';

interface AccentPreset {
  label: string;
  preview: string;
  light: { primary: string; ring: string };
  dark: { primary: string; ring: string };
}

export const ACCENTS: Record<Accent, AccentPreset> = {
  neutral: {
    label: 'Neutral',
    preview: '#18181b',
    light: { primary: '240 5.9% 10%', ring: '240 5.9% 10%' },
    dark: { primary: '0 0% 98%', ring: '240 4.9% 83.9%' },
  },
  blue: {
    label: 'Blue',
    preview: '#2563eb',
    light: { primary: '221 83% 53%', ring: '221 83% 53%' },
    dark: { primary: '217 91% 60%', ring: '217 91% 60%' },
  },
  emerald: {
    label: 'Emerald',
    preview: '#059669',
    light: { primary: '160 84% 39%', ring: '160 84% 39%' },
    dark: { primary: '158 64% 52%', ring: '158 64% 52%' },
  },
  rose: {
    label: 'Rose',
    preview: '#e11d48',
    light: { primary: '346 77% 50%', ring: '346 77% 50%' },
    dark: { primary: '346 77% 60%', ring: '346 77% 60%' },
  },
  amber: {
    label: 'Amber',
    preview: '#d97706',
    light: { primary: '32 95% 44%', ring: '32 95% 44%' },
    dark: { primary: '43 96% 56%', ring: '43 96% 56%' },
  },
};

interface AccentState {
  accent: Accent;
  setAccent: (accent: Accent) => void;
}

export const useAccentStore = create<AccentState>()(
  persist(
    set => ({
      accent: 'neutral',
      setAccent: accent => set({ accent }),
    }),
    {
      name: 'accent-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
