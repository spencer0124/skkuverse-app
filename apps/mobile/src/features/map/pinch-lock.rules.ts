export interface PinchLock {
  pinching: boolean;
  locked: boolean;
}

export const NO_PINCH: PinchLock = { pinching: false, locked: false };

export function stepPinchLock(s: PinchLock, touches: number, following: boolean): PinchLock {
  if (touches === 0) return s.pinching ? NO_PINCH : s;
  if (touches >= 2 && !s.pinching) return { pinching: true, locked: following };
  return s;
}
