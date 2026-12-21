import { create } from 'zustand';

export interface LaunchStore {
  splashUp: boolean;
  setSplashUp: (up: boolean) => void;
}

export const useLaunchStore = create<LaunchStore>()((set) => ({
  splashUp: true,
  setSplashUp: (up) => set({ splashUp: up }),
}));
