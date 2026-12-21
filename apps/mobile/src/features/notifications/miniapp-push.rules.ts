export interface ArrayFieldValues<S> {
  arrayUnion: (value: string) => S;
  arrayRemove: (value: string) => S;
}

export function miniAppSubscriptionMutation<S>(
  miniAppId: string,
  on: boolean,
  fv: ArrayFieldValues<S>,
): Record<string, unknown> {
  if (on) {
    return { enabled: true, miniAppSelections: fv.arrayUnion(miniAppId) };
  }
  return { miniAppSelections: fv.arrayRemove(miniAppId) };
}

export function optInsToReapply({
  prevUid,
  uid,
  optIns,
}: {
  prevUid: string | null;
  uid: string | null;
  optIns: readonly string[];
}): string[] {
  if (!prevUid || !uid || prevUid === uid) return [];
  return [...optIns];
}

export function enabledAfterOnboardingDecline({
  miniAppSelections,
  optIns,
}: {
  miniAppSelections: readonly string[] | undefined;
  optIns: readonly string[];
}): boolean {
  return (miniAppSelections?.length ?? 0) > 0 || optIns.length > 0;
}

type PermissionStatus = 'authorized' | 'provisional' | 'denied' | 'notDetermined' | string;

export function isMiniAppPushOn(
  preferences: { enabled?: boolean; miniAppSelections?: readonly string[] },
  miniAppId: string,
  permissionStatus: PermissionStatus,
): boolean {
  const granted = permissionStatus === 'authorized' || permissionStatus === 'provisional';
  return (
    granted &&
    preferences.enabled === true &&
    (preferences.miniAppSelections ?? []).includes(miniAppId)
  );
}

export function createKeyedSingleFlight<T>(): (
  key: string,
  run: () => Promise<T>,
) => Promise<T> {
  const inFlight = new Map<string, Promise<T>>();
  return (key, run) => {
    const existing = inFlight.get(key);
    if (existing) return existing;
    const attempt = run().finally(() => {
      if (inFlight.get(key) === attempt) inFlight.delete(key);
    });
    inFlight.set(key, attempt);
    return attempt;
  };
}

export function shouldQueryPermissionAtLaunch({
  onboardingCompleted,
  persistedStatus,
  optIns,
}: {
  onboardingCompleted: boolean;
  persistedStatus: PermissionStatus;
  optIns: readonly string[];
}): boolean {
  if (persistedStatus === 'notDetermined') return false;
  return onboardingCompleted || optIns.length > 0;
}

export function pendingOptInRetries(
  due: readonly string[],
  granted: boolean,
): { write: string[]; deny: string[] } {
  return granted ? { write: [...due], deny: [] } : { write: [], deny: [...due] };
}

export function createOnceWhenSignedIn(
  isSignedIn: () => boolean,
  run: () => Promise<void>,
): () => Promise<void> {
  let started = false;
  return async () => {
    if (started || !isSignedIn()) return;
    started = true;
    await run();
  };
}
