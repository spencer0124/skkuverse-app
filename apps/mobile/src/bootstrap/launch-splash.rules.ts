export type LaunchPhase = 'ota' | 'init' | 'forceUpdate' | 'ready' | 'error';

/** WHY: the force-update and error screens replace the whole tree, the JS splash included. */
export function waitsForSplashLogo(phase: LaunchPhase, splashUp: boolean, nativeSplashDrawsLogo: boolean): boolean {
  return nativeSplashDrawsLogo && splashUp && phase !== 'forceUpdate' && phase !== 'error';
}
