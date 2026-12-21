export function isInstallFirstRun(firstLaunchAt: number | null): boolean {
  return firstLaunchAt === null;
}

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
