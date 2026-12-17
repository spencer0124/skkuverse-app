import * as SplashScreen from 'expo-splash-screen';

/**
 * QUIRK(expo-router): it hides the native splash a frame after its first commit, often before the JS splash's logo
 * has decoded, and Android's exit fade then shows the gap. The app hides it itself, on Android once that logo is drawn.
 */
void SplashScreen.preventAutoHideAsync().catch(() => {});
