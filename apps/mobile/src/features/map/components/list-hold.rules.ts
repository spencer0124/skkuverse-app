/** Below its top detent, gorhom puts the list back to the lock offset on every scroll event. */

export interface ScrollLockContext {
  shouldLockInitialPosition?: boolean;
  initialContentOffsetY?: number;
}

export function holdLockAt(context: ScrollLockContext, y: number): void {
  'worklet';
  context.shouldLockInitialPosition = true;
  context.initialContentOffsetY = y;
}
