import { describe, expect, test } from 'vitest';
import { createAppReadyReport, type SplashLift } from './app-ready.rules';
import { createLaunchGates } from './launch-gates.rules';

const JS_STARTED_AT = 1_000;

const lift = (overrides: Partial<SplashLift> = {}): SplashLift => ({
  now: JS_STARTED_AT + 4_200,
  bootCheckMs: 900,
  gates: {},
  signedIn: true,
  anonFailure: null,
  firstLaunch: false,
  ...overrides,
});

describe('createAppReadyReport: one app_ready per JS runtime, when the splash lifts', () => {
  test('the first lift reports the time since JS start, the boot check, the session and first launch', () => {
    // Arrange
    const report = createAppReadyReport(JS_STARTED_AT);

    // Act
    const params = report(lift({ now: JS_STARTED_AT + 4_200, bootCheckMs: 900, signedIn: false, firstLaunch: true }));

    // Assert
    expect(params).toEqual({ ms: 4_200, boot_check_ms: 900, signed_in: false, first_launch: true });
  });

  test('a later lift in the same runtime reports nothing', () => {
    // Arrange
    const report = createAppReadyReport(JS_STARTED_AT);
    report(lift());

    // Act
    const params = report(lift({ now: JS_STARTED_AT + 60_000 }));

    // Assert
    expect(params).toBeNull();
  });

  test('a new runtime reports its own lift', () => {
    // Arrange
    createAppReadyReport(JS_STARTED_AT)(lift());
    const reloaded = createAppReadyReport(JS_STARTED_AT + 7_000);

    // Act
    const params = reloaded(lift({ now: JS_STARTED_AT + 9_500 }));

    // Assert
    expect(params).toEqual({ ms: 2_500, boot_check_ms: 900, signed_in: true, first_launch: false });
  });
});

describe('app_ready says why a launch is signed out', () => {
  test('a signed-out lift names the last anonymous sign-in failure and its App Check kind', () => {
    // Arrange
    const report = createAppReadyReport(JS_STARTED_AT);

    // Act
    const params = report(lift({ signedIn: false, anonFailure: { cls: 'app_check', acKind: 'unsupported', code: '-14' } }));

    // Assert
    expect(params).toMatchObject({ signed_in: false, anon_result: 'app_check', ac_kind: 'unsupported' });
    expect(params).not.toHaveProperty('code');
  });

  test('a failure with no App Check kind names the class alone', () => {
    // Arrange
    const report = createAppReadyReport(JS_STARTED_AT);

    // Act
    const params = report(lift({ signedIn: false, anonFailure: { cls: 'quota', code: 'auth/too-many-requests' } }));

    // Assert
    expect(params).toMatchObject({ signed_in: false, anon_result: 'quota' });
    expect(params).not.toHaveProperty('ac_kind');
  });

  test('a signed-in lift names no failure, even one left from an earlier attempt', () => {
    // Arrange
    const report = createAppReadyReport(JS_STARTED_AT);

    // Act
    const params = report(lift({ signedIn: true, anonFailure: { cls: 'network', acKind: 'bounded' } }));

    // Assert
    expect(params).toEqual({ ms: 4_200, boot_check_ms: 900, signed_in: true, first_launch: false });
  });
});

describe('app_ready says which gate the launch waited on', () => {
  function gatesRun(): { gates: SplashLift['gates']; now: number } {
    let at = JS_STARTED_AT + 100;
    const gates = createLaunchGates(() => at);
    gates.start('ota_check');
    gates.start('init');
    gates.start('app_config');
    at += 400;
    gates.end('ota_check');
    gates.start('anon_sign_in');
    at += 2_600;
    gates.end('anon_sign_in');
    gates.end('init');
    at += 300;
    gates.end('app_config');
    return { gates: gates.spans(), now: at + 50 };
  }

  test('carries how long each gate ran, beside the wait that is left for the force-update check', () => {
    // Arrange
    const report = createAppReadyReport(JS_STARTED_AT);
    const { gates, now } = gatesRun();

    // Act
    const params = report(lift({ now, gates, bootCheckMs: 300 }));

    // Assert
    expect(params).toEqual({
      ms: 3_450,
      boot_check_ms: 300,
      ota_check_ms: 400,
      init_ms: 3_000,
      anon_sign_in_ms: 2_600,
      app_config_ms: 3_300,
      signed_in: true,
      first_launch: false,
    });
  });

  test('leaves out a gate the launch never started', () => {
    // Arrange
    const report = createAppReadyReport(JS_STARTED_AT);
    const gates = createLaunchGates(() => JS_STARTED_AT + 50);
    gates.start('app_config');
    gates.end('app_config');

    // Act
    const params = report(lift({ gates: gates.spans(), bootCheckMs: null }));

    // Assert
    expect(params).toEqual({ ms: 4_200, app_config_ms: 0, signed_in: true, first_launch: false });
  });
});
