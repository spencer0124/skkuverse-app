/** WHY: only this body logs `building_sheet`; the native-tab card does not, so that shell's events stay unchanged. */

import { useCallback } from 'react';
import { logConnectionTap, track, useViewTracking } from '@/platform/analytics';
import { BuildingDetailContent } from './components/BuildingDetailContent';
import { buildingDetailSourceOf } from '../entry-source.rules';
import type { MapSheetTrackingProps, MapSheetViewProps } from '../sheet-views.types';
import { useMapTask } from '../useMapTask';
import { useBuildingFrame } from './useBuildingFrame';

export function BuildingSheetBody({ tab, entry, sheet, presentation }: MapSheetViewProps<'skku_building'>) {
  const { select } = useMapTask(tab);
  const { placeId, highlightSpaceCd, highlightFloor, source } = entry.request;
  const skkuId = Number(placeId);

  useBuildingFrame(entry);

  const { dismiss, dismissAction } = sheet;
  const handleClose = useCallback(() => {
    track('item_action', { view: 'building_sheet', item_id: placeId, action: dismissAction });
    dismiss();
  }, [dismiss, dismissAction, placeId]);

  const handleConnectionTap = useCallback(
    (targetSkkuId: number, toFloor?: string) => {
      logConnectionTap(skkuId, targetSkkuId);
      select({
        kind: 'skku_building',
        placeId: String(targetSkkuId),
        highlightSpaceCd: null,
        highlightFloor: toFloor ?? null,
        source: 'building_sheet',
      });
    },
    [select, skkuId],
  );

  const handleOpenCalendar = useCallback(() => {
    track('item_action', { view: 'building_sheet', item_id: placeId, action: 'link', target: 'calendar' });
  }, [placeId]);

  const handleAction = useCallback(
    (action: 'section' | 'search', target: string) =>
      track('item_action', { view: 'building_sheet', item_id: placeId, action, target }),
    [placeId],
  );

  return (
    <BuildingDetailContent
      skkuId={skkuId}
      highlightSpaceCd={highlightSpaceCd ?? undefined}
      highlightFloor={highlightFloor ?? undefined}
      source={buildingDetailSourceOf(source)}
      onConnectionTap={handleConnectionTap}
      onClose={handleClose}
      onOpenCalendar={handleOpenCalendar}
      onAction={handleAction}
      listScrolls={presentation.listScrolls}
      holdListAt={sheet.holdListAt}
      pageProgress={sheet.pageProgress}
      raiseToPage={sheet.raiseToPage}
    />
  );
}

export function BuildingSheetTracking({ entry }: MapSheetTrackingProps<'skku_building'>) {
  useViewTracking('building_sheet', entry.request.placeId, entry.request.source);
  return null;
}
