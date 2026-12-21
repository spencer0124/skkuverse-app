import * as SplashScreen from 'expo-splash-screen';

export function hideNativeSplash(): void {
  try {
    SplashScreen.hide();
  } catch {}
}
