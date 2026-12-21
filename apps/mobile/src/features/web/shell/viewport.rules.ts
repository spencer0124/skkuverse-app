import type { Insets, ShellConfig, Viewport } from '@skkuverse/miniapp/protocol';

export interface ViewportInput {
  shell: Pick<ShellConfig, 'bar' | 'header'>;
  insets: Insets;
  headerHeight: number;
  bottomBarAboveSafeArea: number;
  glassAvailable: boolean;
}

// useHeaderHeight can report a bogus value before its layout settles.
const nonNegative = (n: number) => (Number.isFinite(n) && n > 0 ? Math.round(n) : 0);

export function computeViewport({
  shell,
  insets,
  headerHeight,
  bottomBarAboveSafeArea,
  glassAvailable,
}: ViewportInput): Viewport {
  const overlay = shell.header === 'overlay';
  const bottomBar = shell.bar === 'bottom';
  const top = nonNegative(insets.top);

  return {
    safeArea: {
      top: overlay ? top : 0,
      bottom: nonNegative(insets.bottom),
      left: nonNegative(insets.left),
      right: nonNegative(insets.right),
    },
    contentSafeArea: {
      top: overlay ? nonNegative(headerHeight - top) : 0,
      bottom: bottomBar ? nonNegative(bottomBarAboveSafeArea) : 0,
      left: 0,
      right: 0,
    },
    chrome: glassAvailable && (overlay || bottomBar) ? 'glass' : 'opaque',
  };
}
