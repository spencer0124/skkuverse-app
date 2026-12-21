import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
// @ts-expect-error -- react-dom ships no types in this repo, and the probe needs only renderToStaticMarkup
import { renderToStaticMarkup as renderUntyped } from 'react-dom/server';
import { withSpring } from 'react-native-reanimated';
import { TabBarMinimizeProvider, useMinimizeOnScroll } from './useTabBarMinimize';

const renderToStaticMarkup: (element: ReactNode) => string = renderUntyped;

vi.mock('react-native-reanimated', () => ({
  useSharedValue: <T,>(initial: T) => {
    let current = initial;
    return { get: () => current, set: (next: T) => void (current = next) };
  },
  withSpring: vi.fn((to: number) => to),
  useAnimatedScrollHandler: (handlers: unknown) => handlers,
}));

type ScrollHandlers = { onScroll: (event: ReturnType<typeof scrolledTo>) => void };

function scrolledTo(y: number) {
  return { contentOffset: { x: 0, y }, contentSize: { width: 400, height: 4000 }, layoutMeasurement: { width: 400, height: 800 } };
}

function scrollHandlersUnder(wrap: (child: ReactNode) => ReactNode): ScrollHandlers {
  let handlers: ScrollHandlers | null = null;
  function Probe() {
    handlers = useMinimizeOnScroll() as unknown as ScrollHandlers;
    return null;
  }
  renderToStaticMarkup(wrap(<Probe />));
  if (!handlers) throw new Error('the probe did not render');
  return handlers;
}

beforeEach(() => {
  vi.mocked(withSpring).mockClear();
});

describe('useMinimizeOnScroll', () => {
  it('minimizes the shared tab bar on a scroll down', () => {
    const { onScroll } = scrollHandlersUnder((child) => <TabBarMinimizeProvider>{child}</TabBarMinimizeProvider>);

    onScroll(scrolledTo(200));

    expect(withSpring).toHaveBeenCalledWith(1, expect.anything());
  });

  it('runs no spring when no shell provides a tab bar to minimize', () => {
    const { onScroll } = scrollHandlersUnder((child) => child);

    onScroll(scrolledTo(200));

    expect(withSpring).not.toHaveBeenCalled();
  });
});
