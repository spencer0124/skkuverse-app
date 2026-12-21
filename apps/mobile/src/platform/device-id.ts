import { uuid } from 'expo-modules-core';
import { createMMKV } from 'react-native-mmkv';

const DEVICE_ID_KEY = 'device_id';
const mmkv = createMMKV({ id: 'skkubus-device' });

let cached: string | null = null;

export function getOrCreateDeviceId(): string {
  if (cached) return cached;

  const existing = mmkv.getString(DEVICE_ID_KEY);
  if (existing) {
    cached = existing;
    return existing;
  }

  const id = uuid.v4();
  mmkv.set(DEVICE_ID_KEY, id);
  cached = id;
  return id;
}
