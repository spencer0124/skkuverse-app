import { kstMinutesOfDay } from '@skkuverse/shared';
import type { LayerLens, MapLayerDef, MapTabId } from './map-config.types';
import { isDailyWindowOpen } from './layer-schedule.rules';
import { DEFAULT_TABS } from './map.constants';

export function isFestivalLayer(layer: MapLayerDef): boolean {
  return layer.chipGroupId !== null;
}

export interface LayerVisibilityInputs {
  stackLens: LayerLens;
  userToggles: LayerLens;
  tabDefault: LayerLens;
}

export function defaultVisibleAt(layer: MapLayerDef, now: number): boolean {
  const when = layer.defaultVisibleWhen;
  if (when === null) return false;
  switch (when.kind) {
    case 'always':
      return true;
    case 'never':
      return false;
    case 'scheduled': {
      const minutes = kstMinutesOfDay(now);
      return when.windows.some((w) => isDailyWindowOpen(w, minutes));
    }
  }
}

export function isLayerVisible(
  layer: MapLayerDef,
  inputs: LayerVisibilityInputs,
  now: number,
): boolean {
  if (!layer.userConfigurable) return defaultVisibleAt(layer, now);
  return (
    inputs.stackLens[layer.id] ??
    inputs.userToggles[layer.id] ??
    inputs.tabDefault[layer.id] ??
    defaultVisibleAt(layer, now)
  );
}

export function tabDefaultLens(
  tab: MapTabId,
  layers: readonly MapLayerDef[],
): Record<string, boolean> {
  return Object.fromEntries(
    layers.filter((l) => !(l.tabs ?? DEFAULT_TABS).includes(tab)).map((l) => [l.id, false]),
  );
}

export function isLayerDimmed(
  layer: MapLayerDef,
  inputs: LayerVisibilityInputs,
  dimOthers: boolean,
): boolean {
  return dimOthers && inputs.stackLens[layer.id] === undefined && inputs.userToggles[layer.id] !== true;
}

export type TabScope = 'all' | 'byTab';

export function tabDefaultFor(scope: TabScope, tab: MapTabId, layers: readonly MapLayerDef[]): Record<string, boolean> {
  return scope === 'all' ? {} : tabDefaultLens(tab, layers);
}
