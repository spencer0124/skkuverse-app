import { describe, expect, test } from 'vitest';
import { createLaunchGates, type GateSpans } from './launch-gates.rules';
import type { LaunchPhase } from './launch-splash.rules';
import { LAUNCH_STUCK_AFTER_MS, createLaunchStuckWatch, isBehindSplash, type StuckLook } from './launch-stuck.rules';

const JS_STARTED_AT = 10_000;
const DUE = JS_STARTED_AT + LAUNCH_STUCK_AFTER_MS;

function spansWhere(run: (gates: ReturnType<typeof createLaunchGates>, at: (ms: number) => void) => void): GateSpans {
  let now = JS_STARTED_AT;
  const gates = createLaunchGates(() => now);
  run(gates, (ms) => {
    now = JS_STARTED_AT + ms;
  });
  return gates.spans();
}

const look = (overrides: Partial<StuckLook> = {}): StuckLook => ({
  now: DUE,
  phase: 'init',
  spans: {},
  firstLaunch: false,
  ...overrides,
});

describe('the foreground clock: 15 s of the launch spent in front of the user', () => {
  test('is due 15 s after the bundle starts when the app stays in the foreground', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);

    // Act
    const left = watch.msLeft(JS_STARTED_AT + 4_000);

    // Assert
    expect(left).toBe(LAUNCH_STUCK_AFTER_MS - 4_000);
  });

  test('stops counting in the background and goes on from there on return', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);

    // Act
    watch.setActive(JS_STARTED_AT + 5_000, false);
    const whileAway = watch.msLeft(JS_STARTED_AT + 5_000 + 16_000);
    watch.setActive(JS_STARTED_AT + 5_000 + 16_000, true);
    const onReturn = watch.msLeft(JS_STARTED_AT + 5_000 + 16_000);

    // Assert
    expect(whileAway).toBeNull();
    expect(onReturn).toBe(LAUNCH_STUCK_AFTER_MS - 5_000);
  });

  test('a launch that starts in the background counts from its first foreground moment', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, false);

    // Act
    const beforeForeground = watch.msLeft(JS_STARTED_AT + 3_000);
    watch.setActive(JS_STARTED_AT + 3_000, true);

    // Assert
    expect(beforeForeground).toBeNull();
    expect(watch.msLeft(JS_STARTED_AT + 3_000)).toBe(LAUNCH_STUCK_AFTER_MS);
  });

  test('says the same when told the same state twice', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);

    // Act
    watch.setActive(JS_STARTED_AT + 2_000, true);
    watch.setActive(JS_STARTED_AT + 6_000, false);
    watch.setActive(JS_STARTED_AT + 7_000, false);

    // Assert
    watch.setActive(JS_STARTED_AT + 20_000, true);
    expect(watch.msLeft(JS_STARTED_AT + 20_000)).toBe(LAUNCH_STUCK_AFTER_MS - 6_000);
  });

  test('is not asked again once the launch is over', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);

    // Act
    watch.close();

    // Assert
    expect(watch.msLeft(JS_STARTED_AT + 1_000)).toBeNull();
  });
});

describe('launch_stuck: the report for a launch still behind the splash', () => {
  test('names the phase, the gates not yet ended and how long each has run', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);
    const spans = spansWhere((gates, at) => {
      gates.start('ota_check');
      gates.start('init');
      gates.start('app_config');
      at(900);
      gates.end('ota_check');
      at(1_800);
      gates.end('app_config');
    });

    // Act
    const params = watch.report(look({ phase: 'init', spans, firstLaunch: true }));

    // Assert
    expect(params).toEqual({
      ms: LAUNCH_STUCK_AFTER_MS,
      phase: 'init',
      pending: 'init,anon_sign_in',
      first_launch: true,
      ota_check_ms: 900,
      init_ms: LAUNCH_STUCK_AFTER_MS,
      app_config_ms: 1_800,
    });
  });

  test('a gate that started and has not ended shows how long it has run, and one that never started shows none', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);
    const spans = spansWhere((gates, at) => {
      gates.start('init');
      at(4_000);
      gates.start('anon_sign_in');
    });

    // Act
    const params = watch.report(look({ phase: 'init', spans }));

    // Assert
    expect(params).toMatchObject({ pending: 'ota_check,init,anon_sign_in,app_config', anon_sign_in_ms: 11_000 });
    expect(params).not.toHaveProperty('ota_check_ms');
  });

  test('with every gate ended and the splash still up, it says so', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);
    const spans = spansWhere((gates) => {
      for (const gate of ['ota_check', 'init', 'anon_sign_in', 'app_config'] as const) {
        gates.start(gate);
        gates.end(gate);
      }
    });

    // Act
    const params = watch.report(look({ phase: 'ready', spans }));

    // Assert
    expect(params).toMatchObject({ phase: 'ready', pending: 'none' });
  });

  test('sends nothing before 15 s of foreground time, even if asked', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);

    // Act
    const params = watch.report(look({ now: DUE - 1 }));

    // Assert
    expect(params).toBeNull();
  });

  test('sends nothing for 15 s that passed while the app was in the background', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);
    watch.setActive(JS_STARTED_AT + 3_000, false);

    // Act
    const params = watch.report(look({ now: JS_STARTED_AT + 3_000 + 600_000 }));

    // Assert
    expect(params).toBeNull();
  });

  test('sends once after the time spent in front adds up, whatever the time away', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);
    watch.setActive(JS_STARTED_AT + 5_000, false);
    watch.setActive(JS_STARTED_AT + 21_000, true);

    // Act
    const early = watch.report(look({ now: JS_STARTED_AT + 21_000 + 9_999 }));
    const due = watch.report(look({ now: JS_STARTED_AT + 21_000 + 10_000 }));

    // Assert
    expect(early).toBeNull();
    expect(due).toMatchObject({ ms: 31_000, phase: 'init' });
  });

  test('a second ask in the same runtime sends nothing', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);
    watch.report(look());

    // Act
    const again = watch.report(look({ now: DUE + 5_000 }));

    // Assert
    expect(again).toBeNull();
  });

  test('sends nothing once the splash has lifted', () => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);
    watch.close();

    // Act
    const params = watch.report(look({ now: DUE + 1_000 }));

    // Assert
    expect(params).toBeNull();
  });

  test.each(['forceUpdate', 'error'] as const)('sends nothing on the %s screen, which replaces the splash', (phase) => {
    // Arrange
    const watch = createLaunchStuckWatch(JS_STARTED_AT, true);

    // Act
    const params = watch.report(look({ phase }));

    // Assert
    expect(params).toBeNull();
    expect(watch.msLeft(DUE)).toBeNull();
  });
});

describe('isBehindSplash', () => {
  test('is true for the phases the splash covers and false for the screens that replace it', () => {
    // Arrange
    const phases: LaunchPhase[] = ['ota', 'init', 'ready', 'forceUpdate', 'error'];

    // Act
    const behind = phases.filter(isBehindSplash);

    // Assert
    expect(behind).toEqual(['ota', 'init', 'ready']);
  });
});
