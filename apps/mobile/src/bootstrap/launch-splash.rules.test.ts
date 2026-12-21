import { describe, expect, it } from 'vitest';
import {
  LAUNCH_START,
  splashLifts,
  stepLaunch,
  waitsForSplashLogo,
  type LaunchEvent,
  type LaunchPhase,
  type LaunchScreen,
} from './launch-splash.rules';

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

const play = (events: readonly LaunchEvent[], from: LaunchScreen = LAUNCH_START): LaunchScreen =>
  events.reduce(stepLaunch, from);

const READY_UP: LaunchEvent[] = [{ kind: 'otaSettled' }, { kind: 'bootChecked', forceUpdate: false }];

describe('stepLaunch: the launch screen, from the update check to the app', () => {
  it('starts behind the splash on the update check', () => {
    expect(LAUNCH_START).toEqual({ phase: 'ota', splashUp: true });
    expect(splashLifts(LAUNCH_START)).toBe(false);
  });

  it('goes from the update check to init, and the splash lifts once the boot check lets the app in', () => {
    const init = play([{ kind: 'otaSettled' }]);
    const ready = play(READY_UP);

    expect(init.phase).toBe('init');
    expect(splashLifts(init)).toBe(false);
    expect(ready).toEqual({ phase: 'ready', splashUp: true });
    expect(splashLifts(ready)).toBe(true);
    expect(play([{ kind: 'splashDismissed' }], ready)).toEqual({ phase: 'ready', splashUp: false });
  });

  it('shows the force-update screen when the boot check requires an update', () => {
    expect(play([{ kind: 'otaSettled' }, { kind: 'bootChecked', forceUpdate: true }]).phase).toBe('forceUpdate');
  });

  it('fails into the error screen only from init', () => {
    expect(play([{ kind: 'otaSettled' }, { kind: 'initFailed' }]).phase).toBe('error');
    expect(play([{ kind: 'initFailed' }]).phase).toBe('ota');
    expect(play([...READY_UP, { kind: 'initFailed' }]).phase).toBe('ready');
  });

  it('settles the update check once: a late timeout does not take a later phase back to init', () => {
    expect(play([...READY_UP, { kind: 'otaSettled' }]).phase).toBe('ready');
  });

  it('puts the splash back up for a reload', () => {
    const reloading = play([...READY_UP, { kind: 'splashDismissed' }, { kind: 'reloadStarted' }]);

    expect(reloading.splashUp).toBe(true);
    expect(splashLifts(reloading)).toBe(false);
  });
});
