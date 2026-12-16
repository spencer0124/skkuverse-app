import { useT } from '@skkuverse/shared';
import { MapSheetStack } from '../MapSheetStack';
import { useMapTab } from '../useMapTab';
import { ThisWeekSheet } from './components/ThisWeekSheet';

export function ThisWeekMapTab() {
  const { t } = useT();
  useMapTab();
  return (
    <MapSheetStack
      tab="map"
      root={{ profile: 'thisWeekRoot', label: t('thisWeek.a11y.sheet'), body: <ThisWeekSheet /> }}
    />
  );
}
