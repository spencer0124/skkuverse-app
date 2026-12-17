/**
 * WHY: only the install's first runtime defers App Check and the cold sign-in. An update it applies at launch replaces
 * it, while the runtime that update reloads into finds `firstLaunchAt` stamped, and that runtime stays.
 */
export function isInstallFirstRun(firstLaunchAt: number): boolean {
  return firstLaunchAt === 0;
}

/** WHY: settled once the launch's update check can no longer reload this runtime, at `OTA_TIMEOUT_MS` at the latest. */
export interface OtaDecision {
  readonly decided: Promise<void>;
  readonly decide: () => void;
}

export function createOtaDecision(): OtaDecision {
  let decide: () => void = () => {};
  const decided = new Promise<void>((resolve) => {
    decide = resolve;
  });
  return { decided, decide };
}
