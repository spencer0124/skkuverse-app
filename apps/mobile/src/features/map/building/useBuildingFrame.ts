import { useEffect, useRef } from 'react';
import { toBuildingCamera } from '../camera-targets.rules';
import type { MapSheetEntryOf } from '../sheet-stack.types';
import { useMapCommands } from '../useMapCommands';
import { useMapWorld } from '../useMapWorld';
import { useBuildingDetail } from './useBuildingDetail';

export function useBuildingFrame(entry: MapSheetEntryOf<'skku_building'>) {
  const { mapConfig } = useMapWorld();
  const { moveTo } = useMapCommands();
  const { data } = useBuildingDetail(Number(entry.request.placeId));
  const framedEntry = useRef<number | null>(null);
  useEffect(() => {
    const building = data?.building;
    if (framedEntry.current === entry.id || !building || !mapConfig) return;
    framedEntry.current = entry.id;
    if (!building.position) return;
    const camera = toBuildingCamera({ ...building.position, campus: building.campus }, entry.request.source, mapConfig);
    if (camera) moveTo(camera, { request: 'sheet' });
  }, [entry.id, entry.request.source, data, mapConfig, moveTo]);
}
