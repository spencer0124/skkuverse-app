import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { readTotalMemory } from '@/platform/device';
import { canvasPresenceFor, type CanvasPresence } from '../../canvas-presence.rules';
import { useStableHandler } from './useStableHandler';

export function useCanvasPresence(...holdBeforeRelease: (() => void)[]): boolean {
  const [presence, setPresence] = useState<CanvasPresence>('live');
  const holdThenRelease = useStableHandler(() => {
    holdBeforeRelease.forEach((hold) => hold());
    setPresence('released');
  });
  useEffect(() => {
    const device = { os: Platform.OS, totalMemory: readTotalMemory() };
    const sub = AppState.addEventListener('change', (state) => {
      const next = canvasPresenceFor(device, state);
      if (next === 'released') holdThenRelease();
      else setPresence(next);
    });
    return () => sub.remove();
  }, [holdThenRelease]);
  return presence === 'live';
}
