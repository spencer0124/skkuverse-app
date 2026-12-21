const stores = new Map<string, Map<string, string>>();

export function createMMKV({ id }: { id: string }) {
  const store = stores.get(id) ?? new Map<string, string>();
  stores.set(id, store);
  return {
    getString: (key: string): string | undefined => store.get(key),
    set: (key: string, value: string): void => {
      store.set(key, value);
    },
    remove: (key: string): boolean => store.delete(key),
    contains: (key: string): boolean => store.has(key),
    getAllKeys: (): string[] => [...store.keys()],
    clearAll: (): void => store.clear(),
  };
}

export function resetMMKV(): void {
  for (const store of stores.values()) store.clear();
}
