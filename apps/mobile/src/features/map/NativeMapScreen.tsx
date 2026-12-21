import { MapHost } from './MapHost';
import { MapSheetCards, MapSheetViews } from './MapSheetViews';
import { MapTabScreen } from './MapTabScreen';
import type { MapSheetViewTable } from './sheet-views.types';

const SHEET_VIEWS = { ...MapSheetViews, ...MapSheetCards } satisfies Partial<MapSheetViewTable>;

export function NativeMapScreen() {
  return (
    <MapHost sheetViews={SHEET_VIEWS} tabScope="all" tab="map">
      <MapTabScreen legacySheet />
    </MapHost>
  );
}
