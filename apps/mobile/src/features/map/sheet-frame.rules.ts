import type { LatLng } from '@skkuverse/shared';
import type { CameraRequestKind } from './camera-request.rules';
import type { MapChipCamera, MapTabId } from './map-config.types';

export interface SheetFrameOwner {
  tab: MapTabId;
  top: number | null;
}

export type HeldSheetFrame = SheetFrameOwner &
  ({ kind: 'move'; target: MapChipCamera } | { kind: 'fit'; points: readonly (LatLng | null)[] });

export function holdsFrame(request: CameraRequestKind | null, visibleMapReady: boolean): boolean {
  return request === 'sheet' && !visibleMapReady;
}

export function heldFrameStep(
  held: SheetFrameOwner,
  now: SheetFrameOwner & { visibleMapReady: boolean },
): 'keep' | 'run' | 'drop' {
  if (held.tab !== now.tab || held.top !== now.top) return 'drop';
  return now.visibleMapReady ? 'run' : 'keep';
}
