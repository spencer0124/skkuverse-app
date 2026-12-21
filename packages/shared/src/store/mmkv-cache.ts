import { createMMKV } from 'react-native-mmkv';

const cacheMmkv = createMMKV({ id: 'skkuverse-cache' });

export function readCache<T>(
  key: string,
  validate: (raw: unknown) => T | null,
): T | null {
  const raw = cacheMmkv.getString(key);
  if (raw === undefined) return null;
  try {
    return validate(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeCache(key: string, value: unknown): void {
  try {
    cacheMmkv.set(key, JSON.stringify(value));
  } catch {
  }
}

export function clearCache(key: string): void {
  cacheMmkv.remove(key);
}
