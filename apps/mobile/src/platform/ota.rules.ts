// WHY: import-free so it loads under `node --experimental-strip-types --test`.

export const EMBEDDED_BUNDLE = 'embedded';

/**
 * WHY: the full id, not a prefix: bundle ids are UUIDv7 whose leading characters are a timestamp,
 * so a prefix tells apart only bundles published over a minute apart.
 */
export function resolveOtaId(bundleId: string | null | undefined, minBundleId: string): string {
  return !bundleId || bundleId === minBundleId ? EMBEDDED_BUNDLE : bundleId;
}

/** WHY: `=== 'beta'`, not `!== 'production'`, fails closed: a build on an unexpected channel is production. */
export function isPrerelease(isDevBuild: boolean, channel: string): boolean {
  return isDevBuild || channel === 'beta';
}

/**
 * WHY: the one list of what a store build leaves out. A closed gate means absent, never a fallback
 * in its place; releasing one deletes its name here, and the compiler names every site to clean up.
 */
export const PRERELEASE_GATES = [
  'thisWeekSheet',
  'buildingCounts',
  'directionsChips',
] as const;

export type PrereleaseGate = (typeof PRERELEASE_GATES)[number];

/** WHY: the splash waits this long for an update; one that stages later waits for the next safe reload. */
export const OTA_TIMEOUT_MS = 10_000;

/** WHY: a return after this long starts a new visit, so a reload then interrupts no task. */
export const BACKGROUND_THRESHOLD_MS = 5 * 60 * 1000;

/**
 * WHY: one check runs at a time, so a check's answer is judged against the window that waits for it.
 * A window opens at launch, behind the splash, or at a long return, and closes when its check answers.
 */
export interface OtaSession {
  readonly isChecking: boolean;
  readonly leftAt: number | null;
  readonly reloadWindowEndsAt: number | null;
}

export type OtaEvent =
  | { readonly kind: 'launch'; readonly at: number }
  | { readonly kind: 'leave'; readonly at: number }
  | { readonly kind: 'return'; readonly at: number; readonly hasStagedBundle: boolean }
  | { readonly kind: 'checked'; readonly at: number; readonly hasStagedBundle: boolean };

export type OtaEffect = 'none' | 'check' | 'reload';

export interface OtaStep {
  readonly session: OtaSession;
  readonly effect: OtaEffect;
}

export const OTA_SESSION_START: OtaSession = { isChecking: false, leftAt: null, reloadWindowEndsAt: null };

function startCheck(session: OtaSession): OtaStep {
  return session.isChecking
    ? { session, effect: 'none' }
    : { session: { ...session, isChecking: true }, effect: 'check' };
}

export function stepOtaSession(session: OtaSession, event: OtaEvent): OtaStep {
  switch (event.kind) {
    case 'launch':
      return startCheck({ ...OTA_SESSION_START, reloadWindowEndsAt: event.at + OTA_TIMEOUT_MS });
    case 'leave':
      return { session: { ...session, leftAt: session.leftAt ?? event.at }, effect: 'none' };
    case 'return': {
      if (session.leftAt === null) return { session, effect: 'none' };
      const inFront = { ...session, leftAt: null };
      if (event.at - session.leftAt < BACKGROUND_THRESHOLD_MS) return startCheck(inFront);
      if (event.hasStagedBundle) return { session: inFront, effect: 'reload' };
      return startCheck({ ...inFront, reloadWindowEndsAt: event.at + OTA_TIMEOUT_MS });
    }
    case 'checked': {
      const { leftAt, reloadWindowEndsAt } = session;
      const isWindowOpen = leftAt === null && reloadWindowEndsAt !== null && event.at < reloadWindowEndsAt;
      return {
        session: { ...session, isChecking: false, reloadWindowEndsAt: null },
        effect: event.hasStagedBundle && isWindowOpen ? 'reload' : 'none',
      };
    }
  }
}
