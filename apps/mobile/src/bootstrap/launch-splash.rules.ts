export type LaunchPhase = 'ota' | 'init' | 'forceUpdate' | 'ready' | 'error';

export function waitsForSplashLogo(phase: LaunchPhase, splashUp: boolean, nativeSplashDrawsLogo: boolean): boolean {
  return nativeSplashDrawsLogo && splashUp && phase !== 'forceUpdate' && phase !== 'error';
}
