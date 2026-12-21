import { CAMPUS_SHEET_POSITION } from './campus-sheet.rules';
import { MapHost } from './MapHost';
import type { MapRootSheets } from './map-host.types';
import { MapSheetCards, MapSheetViews } from './MapSheetViews';
import { MapTabScreen } from './MapTabScreen';
import { MAP_SHEET_PROFILES } from './sheet-stack.constants';
import type { MapSheetViewTable } from './sheet-views.types';

const SHEET_VIEWS = { ...MapSheetViews, ...MapSheetCards } satisfies Partial<MapSheetViewTable>;

const ROOT_SHEETS = {
  map: { profile: MAP_SHEET_PROFILES.campusRoot, legacyPosition: CAMPUS_SHEET_POSITION },
} satisfies MapRootSheets;

export function NativeMapScreen() {
  return (
    <MapHost sheetViews={SHEET_VIEWS} rootSheets={ROOT_SHEETS} tabScope="all" tab="map">
      <MapTabScreen />
    </MapHost>
  );
}
