import { useT } from '@skkuverse/shared';
import { CampusSheetBody } from './components/CampusSheetBody';
import { MapSheetStack } from './MapSheetStack';
import { useMapTab } from './useMapTab';

export function MapTabScreen() {
  const { t } = useT();
  const { sections, sheetContentBottom } = useMapTab();

  return (
    <MapSheetStack
      tab="map"
      root={{
        label: t('map.sheet.a11y.root'),
        body: (
          <CampusSheetBody
            sections={sections}
            bottomPadding={sheetContentBottom}
          />
        ),
      }}
    />
  );
}
