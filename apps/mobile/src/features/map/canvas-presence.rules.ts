/**
 * EVIDENCE: iOS ends a suspended app by its footprint, and unmounting the map lowered it 45 MB 30 s into the
 * background (iOS 26.5 sim, 2 runs). QUIRK(android): kept mounted, since a store build before 3.6.3 lacks the
 * patch that stops a map unmount crashing, and over-the-air updates reach it.
 */

import type { AppStateStatus, Platform } from 'react-native';

export type CanvasPresence = 'live' | 'released';

export interface CanvasDevice {
  os: typeof Platform.OS;
  totalMemory: number | null;
}

/**
 * EVIDENCE: 6 GB iPhones report 5.49-5.56 GiB of physical memory and 8 GB ones 7.47-7.50 GiB (Geekbench,
 * iPhone 12 Pro to 15 Pro Max). None reports more than it has, so 6 GiB splits them with room on both sides.
 */
export const LOW_MEMORY_MAX_BYTES = 6 * 1024 ** 3;

/** WHY: only `background` releases; Control Center and the notification pull-down pass through `inactive`. */
export function canvasPresenceFor({ os, totalMemory }: CanvasDevice, appState: AppStateStatus): CanvasPresence {
  const lowMemory = totalMemory !== null && totalMemory <= LOW_MEMORY_MAX_BYTES;
  return os === 'ios' && lowMemory && appState === 'background' ? 'released' : 'live';
}
