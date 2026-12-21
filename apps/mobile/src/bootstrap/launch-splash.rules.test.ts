import { expect, it } from 'vitest';
import { waitsForSplashLogo, type LaunchPhase } from './launch-splash.rules';

const SPLASH_PHASES: LaunchPhase[] = ['ota', 'init', 'ready'];

it('waits for the logo while the JS splash covers the launch', () => {
  for (const phase of SPLASH_PHASES) expect(waitsForSplashLogo(phase, true, true)).toBe(true);
});

it('hides at once when the splash has lifted', () => {
  for (const phase of SPLASH_PHASES) expect(waitsForSplashLogo(phase, false, true)).toBe(false);
});

it('hides at once on the force-update and error screens, which draw no JS splash', () => {
  for (const splashUp of [true, false]) {
    expect(waitsForSplashLogo('forceUpdate', splashUp, true)).toBe(false);
    expect(waitsForSplashLogo('error', splashUp, true)).toBe(false);
  }
});

it('never waits when the native splash draws no logo to hand over', () => {
  for (const phase of [...SPLASH_PHASES, 'forceUpdate', 'error'] as const) {
    for (const splashUp of [true, false]) expect(waitsForSplashLogo(phase, splashUp, false)).toBe(false);
  }
});
