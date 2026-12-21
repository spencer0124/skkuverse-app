import { createMMKV } from 'react-native-mmkv';

const mmkv = createMMKV({ id: 'usage-counters' });

export type UsageKey = 'miniapp' | `miniapp:${string}` | 'game_open' | `game_open:${string}` | `game:${string}`;

export function bumpUsage(key: UsageKey): number {
  const n = (mmkv.getNumber(key) ?? 0) + 1;
  mmkv.set(key, n);
  return n;
}
