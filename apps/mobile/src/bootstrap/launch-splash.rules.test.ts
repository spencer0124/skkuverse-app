/**
 * The native splash hands over to the JS splash once the JS splash has drawn
 * its logo, so the native exit fade never shows a gap. Every launch screen that
 * draws no JS splash takes the native one down at once, or it would stay over
 * that screen with nothing left to hide it.
 */
import { expect, it } from 'vitest';
import { waitsForSplashLogo, type LaunchPhase } from './launch-splash.rules';

const SPLASH_PHASES: LaunchPhase[] = ['ota', 'init', 'ready'];

it('waits for the logo while the JS splash covers the launch', () => {
  for (const phase of SPLASH_PHASES) expect(waitsForSplashLogo(phase, true)).toBe(true);
});

it('hides at once when the splash has lifted', () => {
  for (const phase of SPLASH_PHASES) expect(waitsForSplashLogo(phase, false)).toBe(false);
});

it('hides at once on the force-update and error screens, which draw no JS splash', () => {
  for (const splashUp of [true, false]) {
    expect(waitsForSplashLogo('forceUpdate', splashUp)).toBe(false);
    expect(waitsForSplashLogo('error', splashUp)).toBe(false);
  }
});
