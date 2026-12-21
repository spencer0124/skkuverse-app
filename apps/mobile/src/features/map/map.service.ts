import { router } from 'expo-router';
import { useSettingsStore, type MapPlaceRef, type TabRoute } from '@skkuverse/shared';
import { handleSduiAction, openWebView } from '@/features/web/web.service';
import { logCampusContentSelect, markTabSwitch, track } from '@/platform/analytics';
import type { ChipSource } from '@/platform/analytics.types';
import type { EntrySource } from '@/platform/analytics.rules';
import { devLog } from '@/platform/dev-log';
import { planChipRun, type ChipRun } from './chips.rules';
import { activeChip, decideBack, placeKindOf, sheetTabFor, topEntry } from './map-task.rules';
import { mapTabOf, tabRouteOf } from './map-tabs.rules';
import { SHEET_KIND_HOME_TAB } from './map-tabs.constants';
import { mapPlaceLinkQueue, useMapStore, type MapPlaceLinkInput } from './map.store';
import type { LayerLens, MapChip, MapLayerDef, MapTabId } from './map-config.types';
import type { MapSheetKind, MapSheetRequest, PageOrigin } from './sheet-stack.types';
import { decideClose, leftATab, toPageOrigin, type CloseTrigger } from './sheet-close.rules';
import type { MapSheetViewTable } from './sheet-views.types';
import { initialDetentOf, viewOf } from './sheet-stack.rules';
import type { MapCommands } from './map-host.types';
import type { TabScope } from './layers.rules';

export { mapPlaceLinkQueue as pendingMapPlaceLink, mapChipLinkQueue as pendingMapChipLink } from './map.store';

export function openMapAtPlace(ref: MapPlaceRef, source?: EntrySource, origin?: PageOrigin): void {
  if (origin) {
    openPlaceFromAbove(ref, source, origin);
    return;
  }
  const tab = SHEET_KIND_HOME_TAB[placeKindOf(ref)];
  dismissToPlaceTab({ ...ref, source, tab }, true);
}

export function openPlaceFromAbove(ref: MapPlaceRef, source?: EntrySource, origin?: PageOrigin): void {
  const tab = tabBeneath(placeKindOf(ref));
  const link = { ...ref, source, tab, ...(origin && { origin: toPageOrigin(origin) }) };
  dismissToPlaceTab(link, tabRouteOf(tab) !== useSettingsStore.getState().lastTab);
}

function dismissToPlaceTab(link: MapPlaceLinkInput, switchesTab: boolean): void {
  mapPlaceLinkQueue.set(link);
  const route = tabRouteOf(link.tab);
  if (switchesTab) markTabSwitch(route, 'sheet');
  router.dismissTo(`/(tabs)/${route}` as never);
}

export function tabBeneath(kind: MapSheetKind): MapTabId {
  return sheetTabFor(kind, mapTabOf(useSettingsStore.getState().lastTab));
}

export function openSearch(from: MapTabId): void {
  logCampusContentSelect({ content_type: 'search_button', item_id: from });
  router.push('/search');
}

export interface ChipRunHost {
  scope: TabScope;
  layers: readonly MapLayerDef[];
  moveTo: MapCommands['moveTo'];
  lowerToReveal: MapCommands['lowerToReveal'];
}

function ranIn(run: ChipRun): MapTabId {
  return run.kind === 'map' ? 'map' : 'transit';
}

export function runChip(chip: MapChip, tappedIn: MapTabId, source: ChipSource, host: ChipRunHost): void {
  const run = planChipRun(chip, tappedIn, host.scope, host.layers);
  const tabs = host.scope === 'byTab' ? { tab: tappedIn, ...(run && { ran_in: ranIn(run) }) } : {};
  track('map_chip', { chip_id: chip.id, source, op: 'select', ...tabs });

  const { action } = chip;
  if (action.kind === 'webview') {
    openWebView({ url: action.url, title: chip.label, source: 'chip' });
    return;
  }
  if (action.kind === 'link') {
    handleSduiAction({
      actionType: action.actionType,
      actionValue: action.actionValue,
      webviewTitle: chip.label,
      source: 'chip',
    });
    return;
  }

  if (!run) return;
  if (run.kind === 'transitFilter') {
    devLog('map.chipTransitFilter', { chipId: run.chipId });
    return;
  }
  if (run.task) useMapStore.getState().dispatchTask('map', run.task);
  if (tappedIn !== 'map') {
    markTabSwitch(tabRouteOf('map'), 'chip');
    router.navigate(`/(tabs)/${tabRouteOf('map')}` as never);
  }
  if (run.reveal && !run.task) host.lowerToReveal('map');
  if (run.camera) host.moveTo(run.camera, { request: 'chip' });
}

export function clearChip(scope: TabScope): void {
  const chip = activeChip(useMapStore.getState().tasks.map);
  if (chip) {
    track('map_chip', { chip_id: chip.request.chipId, source: 'row', op: 'clear', ...(scope === 'byTab' && { tab: 'map' as const }) });
  }
  closeSheet('map', { kind: 'releaseChip' });
}

export type SheetOpening = 'push' | 'select' | 'open';

export function openSheet(
  tab: MapTabId,
  how: SheetOpening,
  request: MapSheetRequest,
  layers: LayerLens,
  views: Partial<MapSheetViewTable>,
  origin?: PageOrigin,
): void {
  const def = viewOf(views, request.kind);
  if (!def) {
    devLog('map.sheetWithoutView', { kind: request.kind });
    return;
  }
  const key = def.keyOf(request);
  const detent = initialDetentOf(def, request);
  useMapStore.getState().dispatchTask(tab, { type: how, request, key, layers, detent, ...(origin && { origin }) });
}

export function closeSheet(tab: MapTabId, trigger: CloseTrigger): void {
  const { tasks, dispatchTask } = useMapStore.getState();
  const { action, returnTo } = decideClose(tasks[tab], trigger);
  if (action) dispatchTask(tab, action);
  if (returnTo) router.push({ pathname: returnTo.href, params: returnTo.params } as never);
}

export function backOnMapTab(
  tab: MapTabId,
  views: Partial<MapSheetViewTable>,
  screenReader: boolean,
): 'handled' | 'home' {
  const { tasks, dispatchTask } = useMapStore.getState();
  const back = decideBack(tasks[tab], (request) => initialDetentOf(views[request.kind], request), screenReader);
  switch (back.kind) {
    case 'collapse':
      dispatchTask(tab, { type: 'setDetent', detent: back.to });
      return 'handled';
    case 'pop':
      closeSheet(tab, { kind: 'back' });
      return 'handled';
    case 'home':
      return 'home';
  }
}

export function followFocusedRoute(previous: TabRoute | null, next: TabRoute | null): void {
  if (!leftATab(previous, next)) return;
  const { dispatchTask } = useMapStore.getState();
  dispatchTask('map', { type: 'dropOrigins' });
  dispatchTask('transit', { type: 'dropOrigins' });
}

export function popMapTaskToRoot(tab: MapTabId): boolean {
  if (!topEntry(useMapStore.getState().tasks[tab])) return false;
  closeSheet(tab, { kind: 'retap' });
  return true;
}
