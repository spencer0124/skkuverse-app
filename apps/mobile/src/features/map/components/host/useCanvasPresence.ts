import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { readTotalMemory } from '@/platform/device';
import { canvasPresenceFor, type CanvasPresence } from '../../canvas-presence.rules';
import { useStableHandler } from './useStableHandler';

/** WHY: `onRelease` runs in the same handler as the unmount, so what it saves lands in the render that unmounts. */
export function useCanvasPresence(...onRelease: (() => void)[]): boolean {
  const [presence, setPresence] = useState<CanvasPresence>('live');
  const release = useStableHandler(() => onRelease.forEach((hold) => hold()));
  useEffect(() => {
    const device = { os: Platform.OS, totalMemory: readTotalMemory() };
    const sub = AppState.addEventListener('change', (state) => {
      const next = canvasPresenceFor(device, state);
      if (next === 'released') release();
      setPresence(next);
    });
    return () => sub.remove();
  }, [release]);
  return presence === 'live';
}
