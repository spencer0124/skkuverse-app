import { beforeEach, expect, test, vi } from 'vitest';
import * as SplashScreen from 'expo-splash-screen';
import { hideNativeSplash } from './splash';

let splashUp = true;
let dropNextHide = false;

vi.mock('expo-splash-screen', () => ({
  hide: vi.fn(() => {
    if (dropNextHide) dropNextHide = false;
    else splashUp = false;
  }),
}));

beforeEach(() => {
  splashUp = true;
  dropNextHide = false;
  vi.mocked(SplashScreen.hide).mockClear();
});

test('a hide takes the native splash down before it returns', () => {
  hideNativeSplash();
  expect(splashUp).toBe(false);
});

// A launch hides early (at mount on iOS, once the JS logo is drawn on Android)
// and again when the splash lifts, so a latch that skipped the repeat would
// leave a dropped hide covering the app.
test('a repeated hide recovers one the system dropped', () => {
  dropNextHide = true;
  hideNativeSplash();
  expect(splashUp).toBe(true);
  hideNativeSplash();
  expect(splashUp).toBe(false);
});

test('a failing splash module never breaks the launch', () => {
  vi.mocked(SplashScreen.hide).mockImplementationOnce(() => {
    throw new Error('no splash');
  });
  expect(() => hideNativeSplash()).not.toThrow();
});
