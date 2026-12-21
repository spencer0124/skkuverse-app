// Derived from expo-glass-tabs 0.1.1's `src/minimize-context.tsx` (MIT, David Mokos); the notice is
// `apps/mobile/src/bootstrap/glass-tabs/LICENSE`.
import { createContext, use, useMemo, type PropsWithChildren } from 'react';
import type { NativeScrollEvent } from 'react-native';
import { useAnimatedScrollHandler, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { dampedSpring } from './spring.rules';
import { clampedScrollY, decideMinimize, type MinimizeTarget } from './tab-bar-minimize.rules';

export const MINIMIZE_SPRING = dampedSpring({ response: 0.4, ratio: 0.75 });

export interface MinimizeState {
  progress: SharedValue<number>;
  target: SharedValue<number>;
}

const MinimizeContext = createContext<MinimizeState | null>(null);

export function TabBarMinimizeProvider({ children }: PropsWithChildren) {
  const progress = useSharedValue(0);
  const target = useSharedValue(0);
  const state = useMemo(() => ({ progress, target }), [progress, target]);
  return <MinimizeContext.Provider value={state}>{children}</MinimizeContext.Provider>;
}

export function useTabBarMinimize(): MinimizeState {
  const shared = use(MinimizeContext);
  const progress = useSharedValue(0);
  const target = useSharedValue(0);
  const local = useMemo(() => ({ progress, target }), [progress, target]);
  return shared ?? local;
}

export function useTabBarMinimized(): SharedValue<number> {
  return useTabBarMinimize().progress;
}

export function setMinimized(state: MinimizeState, next: MinimizeTarget): void {
  'worklet';
  if (state.target.get() !== next) {
    state.target.set(next);
    state.progress.set(withSpring(next, MINIMIZE_SPRING));
  }
}

type ScrollReport = Pick<NativeScrollEvent, 'contentOffset' | 'contentSize' | 'layoutMeasurement'>;

export function followScroll(
  state: MinimizeState,
  previousY: SharedValue<number>,
  event: ScrollReport,
  topInset: number,
  drives: boolean,
): void {
  'worklet';
  const y = clampedScrollY({
    offsetY: event.contentOffset.y,
    contentHeight: event.contentSize.height,
    viewportHeight: event.layoutMeasurement.height,
    topInset,
  });
  const dy = y - previousY.get();
  previousY.set(y);
  if (!drives) return;
  const next = decideMinimize(y, dy);
  if (next !== null) setMinimized(state, next);
}

export function useMinimizeOnScroll({ topInset = 0 }: { topInset?: number } = {}) {
  const drives = use(MinimizeContext) !== null;
  const state = useTabBarMinimize();
  const previousY = useSharedValue(0);

  return useAnimatedScrollHandler(
    {
      onScroll: (event) => followScroll(state, previousY, event, topInset, drives),
    },
    [topInset, state, drives],
  );
}
