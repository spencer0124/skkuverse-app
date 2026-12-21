import type { PendingSlot } from '@skkuverse/shared';

export interface LinkLanding<T> {
  link: T;
  isStillWanted: () => boolean;
  openWhenLanded: (open: () => void) => void;
}

interface LandingPlace<T> {
  landingPath: string;
  currentPath: () => string;
  onLeft?: (link: T, now: string) => void;
}

export function consumeLinkForLanding<T>(
  slot: PendingSlot<T>,
  { landingPath, currentPath, onLeft }: LandingPlace<T>,
): LinkLanding<T> | null {
  const link = slot.consume();
  if (link === null) return null;
  const atConsume = currentPath();
  const isStillWanted = (): boolean => {
    const now = currentPath();
    if (now === landingPath || now === atConsume) return true;
    onLeft?.(link, now);
    return false;
  };
  return {
    link,
    isStillWanted,
    openWhenLanded: (open) => {
      requestAnimationFrame(() => {
        if (isStillWanted()) open();
      });
    },
  };
}
