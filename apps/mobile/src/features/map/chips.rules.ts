import type { ActionType } from '@skkuverse/shared';
import { toMapSheetKey, type MapTaskAction } from './map-task.rules';
import type { LayerLens, MapChip, MapChipCamera, MapLayerDef, MapTabId } from './map-config.types';
import { isFestivalLayer, type TabScope } from './layers.rules';
import { REVEAL } from './sheet-detents.constants';
import { MAP_SHEET_PROFILES } from './sheet-stack.constants';
import { DEFAULT_TABS } from './map.constants';


export function chipsForTab(chips: readonly MapChip[], tab: MapTabId): MapChip[] {
  return chips.filter((chip) => (chip.tabs ?? DEFAULT_TABS).includes(tab));
}

function chipsAsInstalledBuildsShow(chips: MapChip[]): MapChip[] {
  return chips.some(isLayersChip) ? chips.filter((chip) => !isLayersChip(chip)) : chips;
}

export function chipsFor(scope: TabScope, tab: MapTabId, chips: MapChip[]): MapChip[] {
  return scope === 'byTab' ? chipsForTab(chips, tab) : chipsAsInstalledBuildsShow(chips);
}

export function chipOfTap(scope: TabScope, tab: MapTabId, chips: MapChip[], chipId: string): MapChip | null {
  return chipsFor(scope, tab, chips).find((chip) => chip.id === chipId) ?? null;
}

function isLayersChip(chip: MapChip): boolean {
  return chip.action.kind === 'layers';
}

export function chipRunsIn(chip: MapChip): MapTabId {
  return chip.opensIn === 'transit' ? 'transit' : 'map';
}

function chipRunsInFor(scope: TabScope, chip: MapChip): MapTabId {
  return scope === 'all' ? 'map' : chipRunsIn(chip);
}


export type ChipRun =
  | { kind: 'map'; task: MapTaskAction | null; camera: MapChipCamera | null; reveal: boolean }
  | { kind: 'transitFilter'; chipId: string };

export function planChipRun(
  chip: MapChip,
  tappedIn: MapTabId,
  scope: TabScope,
  layers: readonly MapLayerDef[],
): ChipRun | null {
  const { action } = chip;
  if (action.kind === 'webview' || action.kind === 'link') return null;
  if (chipRunsInFor(scope, chip) === 'transit') return { kind: 'transitFilter', chipId: chip.id };
  const camera = action.camera;
  if (chip.isReset) return { kind: 'map', task: { type: 'releaseChip' }, camera, reveal: false };
  const next = toChipLayers(chip, layers);
  const reveal = scope === 'byTab' && (next ? !listsEventPlaces(next, layers) : camera !== null);
  if (!next) return { kind: 'map', task: null, camera, reveal };
  return {
    kind: 'map',
    task: {
      type: tappedIn === 'map' ? 'select' : 'push',
      request: { kind: 'chip', chipId: chip.id },
      key: toMapSheetKey({ kind: 'chip', chipId: chip.id }),
      layers: next,
      detent: reveal ? REVEAL : MAP_SHEET_PROFILES.list.opening,
    },
    camera,
    reveal,
  };
}

function listsEventPlaces(write: LayerLens, layers: readonly MapLayerDef[]): boolean {
  return layers.some((l) => write[l.id] === true && isFestivalLayer(l));
}

export type ChipMark = 'leaves' | 'moves' | null;

function linkMark(actionType: ActionType): ChipMark {
  switch (actionType) {
    case 'webview':
    case 'external':
    case 'miniapp':
      return 'leaves';
    case 'route':
    case 'map':
      return 'moves';
    case 'content':
    case 'unknown':
      return null;
  }
}

export function chipMark(chip: MapChip, tappedIn: MapTabId): ChipMark {
  const { action } = chip;
  switch (action.kind) {
    case 'webview':
      return 'leaves';
    case 'link':
      return linkMark(action.actionType);
    case 'focus':
    case 'layers':
      return chipRunsIn(chip) === tappedIn ? null : 'moves';
  }
}

function chipGroupOf(layerIds: readonly string[], layers: readonly MapLayerDef[]): string | null {
  for (const id of layerIds) {
    const group = layers.find((l) => l.id === id)?.chipGroupId;
    if (group) return group;
  }
  return null;
}

function writableGroupLayers(
  group: string,
  layers: readonly MapLayerDef[],
): MapLayerDef[] {
  return layers.filter(
    (l) => l.chipGroupId === group && l.userConfigurable,
  );
}

export function toChipLayers(
  chip: MapChip,
  layers: readonly MapLayerDef[],
): Record<string, boolean> | null {
  const { action } = chip;
  switch (action.kind) {
    case 'layers':
      return namedLayersOn(action.layerIds, layers);
    case 'focus': {
      const group = chipGroupOf(action.layerIds, layers);
      if (group === null) return null;
      const named = new Set(action.layerIds);
      const next: Record<string, boolean> = {};
      for (const layer of writableGroupLayers(group, layers)) {
        next[layer.id] = named.has(layer.id);
      }
      return next;
    }
    case 'webview':
    case 'link':
      return null;
  }
}

function namedLayersOn(layerIds: readonly string[], layers: readonly MapLayerDef[]): Record<string, boolean> | null {
  const named = new Set(layerIds);
  const on = layers.filter((l) => named.has(l.id) && l.userConfigurable);
  return on.length > 0 ? Object.fromEntries(on.map((l) => [l.id, true])) : null;
}
