export type LaunchPhase = 'ota' | 'init' | 'forceUpdate' | 'ready' | 'error';

export function waitsForSplashLogo(phase: LaunchPhase, splashUp: boolean, nativeSplashDrawsLogo: boolean): boolean {
  return nativeSplashDrawsLogo && splashUp && phase !== 'forceUpdate' && phase !== 'error';
}

export interface LaunchScreen {
  readonly phase: LaunchPhase;
  readonly splashUp: boolean;
  readonly reloading: boolean;
}

export type LaunchEvent =
  | { readonly kind: 'otaSettled' }
  | { readonly kind: 'initFailed' }
  | { readonly kind: 'bootChecked'; readonly forceUpdate: boolean }
  | { readonly kind: 'reloadStarted' }
  | { readonly kind: 'reloadFailed' }
  | { readonly kind: 'splashDismissed' };

export const LAUNCH_START: LaunchScreen = { phase: 'ota', splashUp: true, reloading: false };

export function stepLaunch(screen: LaunchScreen, event: LaunchEvent): LaunchScreen {
  switch (event.kind) {
    case 'otaSettled':
      return screen.phase === 'ota' ? { ...screen, phase: 'init' } : screen;
    case 'initFailed':
      return screen.phase === 'init' ? { ...screen, phase: 'error' } : screen;
    case 'bootChecked':
      return { ...screen, phase: event.forceUpdate ? 'forceUpdate' : 'ready' };
    case 'reloadStarted':
      return { ...screen, splashUp: true, reloading: true };
    case 'reloadFailed':
      return { ...screen, reloading: false };
    case 'splashDismissed':
      return { ...screen, splashUp: false };
  }
}

export function splashLifts(screen: LaunchScreen): boolean {
  return screen.phase === 'ready' && !screen.reloading;
}
