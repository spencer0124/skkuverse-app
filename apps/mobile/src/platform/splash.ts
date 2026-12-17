import * as SplashScreen from 'expo-splash-screen';

/**
 * QUIRK(expo-splash-screen): iOS ignores a hide that comes before its view shows, and expo-router never retries one
 * that a re-render cancels, so a launch repeats this call. It is synchronous, so a stuck Expo async call cannot block it.
 */
export function hideNativeSplash(): void {
  try {
    SplashScreen.hide();
  } catch {
    // WHY: the next call tries again; a splash left up is better than a launch that throws.
  }
}
