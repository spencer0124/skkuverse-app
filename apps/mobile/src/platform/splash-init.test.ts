import { expect, test, vi } from 'vitest';
import * as SplashScreen from 'expo-splash-screen';

vi.mock('expo-splash-screen', () => ({ preventAutoHideAsync: vi.fn(() => Promise.resolve(true)) }));

test('loading the app takes the native splash hide away from expo-router', async () => {
  await import('./splash-init');
  expect(SplashScreen.preventAutoHideAsync).toHaveBeenCalledTimes(1);
});
