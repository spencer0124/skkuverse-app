/**
 * EVIDENCE: iOS ends a suspended app by its footprint, and unmounting the map lowered it 45 MB 30 s into the
 * background (iOS 26.5 sim, 2 runs). QUIRK(android): kept mounted, since a store build before 3.6.3 lacks the
 * patch that stops a map unmount crashing, and over-the-air updates reach it.
 */

import type { AppStateStatus, Platform } from 'react-native';

export type CanvasPresence = 'live' | 'released';

/** WHY: only `background` releases; Control Center and the notification pull-down pass through `inactive`. */
export function canvasPresenceFor(os: typeof Platform.OS, appState: AppStateStatus): CanvasPresence {
  return os === 'ios' && appState === 'background' ? 'released' : 'live';
}
