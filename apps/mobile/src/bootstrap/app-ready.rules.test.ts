import { describe, expect, test } from 'vitest';
import { createAppReadyReport, type SplashLift } from './app-ready.rules';

const JS_STARTED_AT = 1_000;

const lift = (overrides: Partial<SplashLift> = {}): SplashLift => ({
  now: JS_STARTED_AT + 4_200,
  bootCheckMs: 900,
  signedIn: true,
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
