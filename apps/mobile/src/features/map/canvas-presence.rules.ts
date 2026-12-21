import type { AppStateStatus, Platform } from 'react-native';

export type CanvasPresence = 'live' | 'released';

export interface CanvasDevice {
  os: typeof Platform.OS;
  totalMemory: number | null;
}

export const LOW_MEMORY_MAX_BYTES = 6 * 1024 ** 3;

export function canvasPresenceFor({ os, totalMemory }: CanvasDevice, appState: AppStateStatus): CanvasPresence {
  const lowMemory = totalMemory !== null && totalMemory <= LOW_MEMORY_MAX_BYTES;
  return os === 'ios' && lowMemory && appState === 'background' ? 'released' : 'live';
}
