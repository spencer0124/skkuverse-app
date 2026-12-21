import { HotUpdater, type ReleaseTransitionKind } from '@hot-updater/react-native';
import { isPrerelease, resolveOtaId, type PrereleaseGate } from './ota.rules';

export interface ReleaseContext {
  app_channel: string;
  ota_id: string;
}

export function releaseContext(): ReleaseContext {
  return {
    app_channel: __DEV__ ? 'dev' : HotUpdater.getChannel(),
    ota_id: resolveOtaId(HotUpdater.getManifest().bundleId, HotUpdater.getMinBundleId()),
  };
}

export function isPrereleaseBuild(): boolean {
  return isPrerelease(__DEV__, HotUpdater.getChannel());
}

export function isGateOpen(_gate: PrereleaseGate): boolean {
  return isPrereleaseBuild();
}

export function checkForUpdate() {
  return HotUpdater.checkForUpdate({ updateStrategy: 'appVersion' });
}

export function reload() {
  return HotUpdater.reload();
}

export interface StageableUpdate {
  readonly transitionKind?: ReleaseTransitionKind;
  updateBundle: () => Promise<boolean>;
}

export interface UpdateStager {
  (update: StageableUpdate): Promise<boolean>;
  /**
   * rc.35 counts a staged bundle as the active selection (`checkForUpdate.ts` 220-301), so
   * a later check in this runtime answers one adoption, then no update; only this record knows a reload is owed.
   */
  hasStaged(): boolean;
}

/**
 * `updateBundle()` resolves true for an `ADOPT_RELEASE` (rc.35 `checkForUpdate.ts`
 * 316-366), which downloads nothing and only records the selection. Reloading on it alone restarts the
 * JS for nothing, so only a real update staged in this runtime makes a reload worth it.
 */
export function createUpdateStager(): UpdateStager {
  let stagedThisRuntime = false;
  const stage = async (update: StageableUpdate) => {
    if (!(await update.updateBundle())) return false;
    if (update.transitionKind !== 'ADOPT_RELEASE') stagedThisRuntime = true;
    return stagedThisRuntime;
  };
  return Object.assign(stage, { hasStaged: () => stagedThisRuntime });
}

export const stageUpdate = createUpdateStager();
