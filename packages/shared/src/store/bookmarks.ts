import { create } from 'zustand';
import type { BookmarkEntry } from './bookmarks.types';

interface BookmarkState {
  entries: Record<string, BookmarkEntry>;
  loaded: boolean;
}

interface BookmarkActions {
  setEntries: (entries: Record<string, BookmarkEntry>) => void;
  clearEntries: () => void;
  applyLocal: (key: string, entry: BookmarkEntry | null) => void;
}

export type BookmarkStore = BookmarkState & BookmarkActions;

export const useBookmarkStore = create<BookmarkStore>((set) => ({
  entries: {},
  loaded: false,

  setEntries: (entries) => set({ entries, loaded: true }),
  clearEntries: () => set({ entries: {}, loaded: false }),
  applyLocal: (key, entry) =>
    set((state) => {
      const next = { ...state.entries };
      if (entry === null) {
        delete next[key];
      } else {
        next[key] = entry;
      }
      return { entries: next };
    }),
}));

export const bookmarkStore = useBookmarkStore;
