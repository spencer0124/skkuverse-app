import { describe, expect, test } from 'vitest';
import {
  BACKGROUND_THRESHOLD_MS,
  EMBEDDED_BUNDLE,
  OTA_SESSION_START,
  OTA_TIMEOUT_MS,
  PRERELEASE_GATES,
  isPrerelease,
  resolveOtaId,
  stepOtaSession,
  type OtaEffect,
  type OtaEvent,
} from './ota.rules';

const MIN = '00000000-0000-0000-0000-000000000000';
const OTA = '0199b6a4-3c2e-7d41-9a8b-1f2e3d4c5b6a';

test('the built-in bundle is embedded, whether named by MIN_BUNDLE_ID or missing', () => {
  expect(resolveOtaId(MIN, MIN)).toBe(EMBEDDED_BUNDLE);
  expect(resolveOtaId('', MIN)).toBe(EMBEDDED_BUNDLE);
  expect(resolveOtaId(null, MIN)).toBe(EMBEDDED_BUNDLE);
  expect(resolveOtaId(undefined, MIN)).toBe(EMBEDDED_BUNDLE);
});

test('an OTA bundle is reported by its full id, which starts with the old 8-character value', () => {
  expect(resolveOtaId(OTA, MIN)).toBe(OTA);
  expect(resolveOtaId(OTA, MIN).startsWith(OTA.slice(0, 8))).toBe(true);
  expect(resolveOtaId(OTA, MIN).length <= 100).toBe(true);
});

test('a development build is prerelease on any channel', () => {
  const channels = ['production', 'beta', ''];
  const results = channels.map((channel) => isPrerelease(true, channel));
  expect(results).toEqual([true, true, true]);
});

test('a release build is prerelease on the beta channel alone', () => {
  const cases: [string, boolean][] = [
    ['beta', true],
    ['production', false],
    ['staging', false],
    ['', false],
  ];
  for (const [channel, expected] of cases) {
    const prerelease = isPrerelease(false, channel);
    expect(prerelease, channel).toBe(expected);
  }
});

test('the gates are exactly the features a store build leaves out', () => {
  const gates = [...PRERELEASE_GATES].sort();
  expect(gates).toStrictEqual(['directionsChips']);
});

function effectsOf(events: readonly OtaEvent[]): OtaEffect[] {
  let session = OTA_SESSION_START;
  return events.map((event) => {
    const step = stepOtaSession(session, event);
    session = step.session;
    return step.effect;
  });
}

const launch = (at = 0): OtaEvent => ({ kind: 'launch', at });
const leave = (at: number): OtaEvent => ({ kind: 'leave', at });
const back = (at: number, hasStagedBundle = false): OtaEvent => ({ kind: 'return', at, hasStagedBundle });
const checked = (at: number, hasStagedBundle: boolean): OtaEvent => ({ kind: 'checked', at, hasStagedBundle });

const SECOND = 1000;
const LONG = BACKGROUND_THRESHOLD_MS;

describe('stepOtaSession', () => {
  test('launch checks for an update', () => {
    const effects = effectsOf([launch()]);
    expect(effects).toEqual(['check']);
  });

  test('a bundle that stages behind the splash reloads only before the launch bound', () => {
    const cases: [number, OtaEffect][] = [
      [OTA_TIMEOUT_MS - 1, 'reload'],
      [OTA_TIMEOUT_MS, 'none'],
      [OTA_TIMEOUT_MS + 1, 'none'],
    ];
    for (const [stagedAt, expected] of cases) {
      const effects = effectsOf([launch(), checked(stagedAt, true)]);
      expect(effects.at(-1), String(stagedAt)).toBe(expected);
    }
  });

  test('a bundle staged after the launch bound reloads at the next long return, without a check', () => {
    const effects = effectsOf([launch(), checked(135 * SECOND, true), leave(200 * SECOND), back(200 * SECOND + LONG, true)]);
    expect(effects).toEqual(['check', 'none', 'none', 'reload']);
  });

  test('a return reloads a staged bundle only after a long background; a shorter one checks instead', () => {
    const leftAt = 60 * SECOND;
    const cases: [number, OtaEffect][] = [
      [LONG - 1, 'check'],
      [LONG, 'reload'],
      [LONG + 1, 'reload'],
    ];
    for (const [away, expected] of cases) {
      const effects = effectsOf([launch(), checked(SECOND, true), leave(leftAt), back(leftAt + away, true)]);
      expect(effects.at(-1), String(away)).toBe(expected);
    }
  });

  test("a short return's check never reloads, and its bundle reloads at the next long return", () => {
    const t = 60 * SECOND;
    const effects = effectsOf([
      launch(),
      checked(SECOND, false),
      leave(t),
      back(t + SECOND),
      checked(t + 2 * SECOND, true),
      leave(t + 3 * SECOND),
      back(t + 3 * SECOND + LONG, true),
    ]);
    expect(effects).toEqual(['check', 'none', 'none', 'check', 'none', 'none', 'reload']);
  });

  test("a long return's check reloads what it stages only before the bound after the return", () => {
    const returnAt = 60 * SECOND + LONG;
    const cases: [number, OtaEffect][] = [
      [OTA_TIMEOUT_MS - 1, 'reload'],
      [OTA_TIMEOUT_MS, 'none'],
      [OTA_TIMEOUT_MS + 1, 'none'],
    ];
    for (const [after, expected] of cases) {
      const effects = effectsOf([
        launch(),
        checked(SECOND, false),
        leave(60 * SECOND),
        back(returnAt),
        checked(returnAt + after, true),
      ]);
      expect(effects.slice(-2), String(after)).toEqual(['check', expected]);
    }
  });

  test('a check that answers while the app is away never reloads; its bundle waits for a long return', () => {
    const effects = effectsOf([launch(), leave(2 * SECOND), checked(5 * SECOND, true), back(5 * SECOND + LONG, true)]);
    expect(effects).toEqual(['check', 'none', 'none', 'reload']);
  });

  test('a short trip away during the launch check keeps the splash window for that check', () => {
    const effects = effectsOf([launch(), leave(2 * SECOND), back(3 * SECOND), checked(5 * SECOND, true)]);
    expect(effects).toEqual(['check', 'none', 'none', 'reload']);
  });

  test('once its check answers, the window closes, so a later check reloads nothing', () => {
    const effects = effectsOf([
      launch(),
      checked(SECOND, false),
      leave(2 * SECOND),
      back(3 * SECOND),
      checked(4 * SECOND, true),
    ]);
    expect(effects).toEqual(['check', 'none', 'none', 'check', 'none']);
  });

  test('a long return while a check runs starts no second check, and that check may still reload', () => {
    const effects = effectsOf([launch(), leave(2 * SECOND), back(2 * SECOND + LONG), checked(3 * SECOND + LONG, true)]);
    expect(effects).toEqual(['check', 'none', 'none', 'reload']);
  });

  test('the background time counts from the first leave, so inactive then background is one trip', () => {
    const leftAt = 60 * SECOND;
    const effects = effectsOf([
      launch(),
      checked(SECOND, true),
      leave(leftAt),
      leave(leftAt + 30 * SECOND),
      back(leftAt + LONG, true),
    ]);
    expect(effects.at(-1)).toBe('reload');
  });

  test('a return with no leave before it does nothing', () => {
    const effects = effectsOf([launch(), checked(SECOND, true), back(LONG * 2, true)]);
    expect(effects.at(-1)).toBe('none');
  });
});
