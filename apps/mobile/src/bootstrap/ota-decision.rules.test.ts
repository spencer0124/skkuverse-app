import { describe, expect, test } from 'vitest';
import { FIRST_LAUNCH_WINDOW_MS, isInFirstLaunchWindow } from '@/platform/analytics.rules';
import { createOtaDecision, isInstallFirstRun } from './ota-decision.rules';

const NOW = 1_800_000_000_000;

async function isSettled(promise: Promise<void>): Promise<boolean> {
  let settled = false;
  void promise.then(() => {
    settled = true;
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  return settled;
}

describe('isInstallFirstRun: which launch waits for the update decision', () => {
  test('a launch that finds firstLaunchAt never stamped is the install first run', () => {
    expect(isInstallFirstRun(0)).toBe(true);
  });

  test('the runtime an update applied at first launch reloads into does not wait, though it is in the first-launch window', () => {
    // Arrange
    const stampedByTheReplacedRuntime = NOW - 20_000;

    // Act
    const waits = isInstallFirstRun(stampedByTheReplacedRuntime);

    // Assert
    expect(isInFirstLaunchWindow(stampedByTheReplacedRuntime, NOW)).toBe(true);
    expect(waits).toBe(false);
  });

  test('every later launch does not wait', () => {
    expect(isInstallFirstRun(NOW - FIRST_LAUNCH_WINDOW_MS * 100)).toBe(false);
  });
});

describe('createOtaDecision: the launch update decision, settled once', () => {
  test('a wait stays pending until the decision', async () => {
    // Arrange
    const decision = createOtaDecision();

    // Act
    const settledBefore = await isSettled(decision.decided);
    decision.decide();
    const settledAfter = await isSettled(decision.decided);

    // Assert
    expect(settledBefore).toBe(false);
    expect(settledAfter).toBe(true);
  });

  test('a second decision is harmless, and a wait that starts after the decision resolves at once', async () => {
    // Arrange
    const decision = createOtaDecision();
    decision.decide();

    // Act
    decision.decide();

    // Assert
    expect(await isSettled(decision.decided)).toBe(true);
  });
});
