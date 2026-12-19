import { useCallback, useMemo, useRef } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { SdsSpacing, getLocalizedText, useT } from '@skkuverse/shared';
import { Sheet, SheetCloseButton, createThemedStyles, useSheetBottomInset } from '@skkuverse/sds';
import { getHsscBuildingName } from '@/features/hssc/building-names.constants';
import { BuildingWeekCalendar } from '@/features/notices/building-week/BuildingWeekCalendar';
import { useBuildingWeekNotices } from '@/features/notices/building-week/useBuildingWeekNotices';
import { logConnectionMapOpen, logFloorExpand } from '@/platform/analytics';
import { SHEET_CONTENT_BOTTOM } from '../../sheet-detents.constants';
import { useAppLanguage } from '../../useAppLanguage';
import type { BuildingDetail } from '../building.types';
import { AccessibilitySection } from './AccessibilitySection';
import { BuildingHeader } from './BuildingHeader';
import { BuildingInfoSection } from './BuildingInfoSection';
import { BuildingSection } from './BuildingSection';
import { FacilitiesSection } from './FacilitiesSection';
import { FloorGuide } from './FloorGuide';
import { IndoorMapSection } from './IndoorMapSection';
import { toFacilityRows } from './facilities.rules';
import { useFloorGuideState } from './useFloorGuideState';
import { useSheetListScroll } from './useSheetListScroll';

/** WHY: a room or floor row scrolls to this far under the top edge, so it does not sit against it. */
const FOCUS_MARGIN = SdsSpacing.x4;

export interface BuildingDetailViewProps {
  data: BuildingDetail;
  skkuId: number;
  highlightSpaceCd?: string;
  highlightFloor?: string;
  onConnectionTap: (targetSkkuId: number, toFloor?: string) => void;
  onClose: () => void;
  /** WHY: called before pushing the floor map, so a card can dismiss itself first. */
  onNavigateAway?: () => void;
  /** WHY: the full list of the campus's week, which is the root of the map tab. */
  onOpenCalendar: () => void;
  listScrolls: boolean;
  holdListAt?: (y: number) => void;
}

export function BuildingDetailView({
  data,
  skkuId,
  highlightSpaceCd,
  highlightFloor,
  onConnectionTap,
  onClose,
  onNavigateAway,
  onOpenCalendar,
  listScrolls,
  holdListAt,
}: BuildingDetailViewProps) {
  const styles = useStyles();
  const lang = useAppLanguage();
  const { t } = useT();
  const bottomInset = useSheetBottomInset();
  const router = useRouter();
  const { scrollRef, scrollToY } = useSheetListScroll(listScrolls, holdListAt);
  const contentRef = useRef<View>(null);
  const guide = useFloorGuideState(data, lang, { spaceCd: highlightSpaceCd, floor: highlightFloor });
  const { rows: weekRows, onOpenRow } = useBuildingWeekNotices(skkuId);

  const hsscName = useMemo(() => getHsscBuildingName(getLocalizedText(data.building.name, 'ko')), [data.building.name]);
  const facilityRows = useMemo(() => toFacilityRows(data.facilities, data.floors, lang), [data.facilities, data.floors, lang]);

  const handleOpenMap = useCallback(() => {
    if (!hsscName) return;
    logConnectionMapOpen('hssc');
    onNavigateAway?.();
    router.push(`/map/hssc?building=${encodeURIComponent(hsscName)}` as never);
  }, [hsscName, onNavigateAway, router]);

  const handleToggleFloor = useCallback(
    (index: number) => {
      guide.toggle(index);
      if (guide.expandedIndex !== index) logFloorExpand(skkuId, data.floors[index]?.floor.ko ?? '');
    },
    [guide, skkuId, data.floors],
  );

  const handleFocusMeasured = useCallback((y: number) => scrollToY(Math.max(0, y - FOCUS_MARGIN)), [scrollToY]);

  const sections = [
    weekRows.length > 0 && (
      <BuildingSection key="calendar" title={t('building.calendar')}>
        <BuildingWeekCalendar rows={weekRows} onOpenRow={onOpenRow} onShowAll={onOpenCalendar} />
      </BuildingSection>
    ),
    hsscName !== null && (
      <BuildingSection key="indoorMap" title={t('building.indoorMap')}>
        <IndoorMapSection
          hsscName={hsscName}
          connections={data.connections}
          onOpenMap={handleOpenMap}
          onConnectionTap={onConnectionTap}
        />
      </BuildingSection>
    ),
    guide.rows.length > 0 && (
      <BuildingSection key="floors" title={t('building.floorGuide')}>
        <FloorGuide
          rows={guide.rows}
          expandedIndex={guide.expandedIndex}
          onToggle={handleToggleFloor}
          highlightSpaceCd={guide.highlightSpaceCd}
          onConnectionTap={onConnectionTap}
          focus={guide.focus}
          contentRef={contentRef}
          onFocusMeasured={handleFocusMeasured}
        />
      </BuildingSection>
    ),
    facilityRows.length > 0 && (
      <BuildingSection key="facilities" title={t('building.facilities')}>
        <FacilitiesSection rows={facilityRows} />
      </BuildingSection>
    ),
    <BuildingSection key="accessibility" title={t('building.accessibility')}>
      <AccessibilitySection accessibility={data.building.accessibility} />
    </BuildingSection>,
    <BuildingSection key="info" title={t('building.buildingInfo')}>
      <BuildingInfoSection building={data.building} />
    </BuildingSection>,
  ].filter((section) => section !== false);

  return (
    <>
      {/* WHY: the X sits beside the scroll view so closing stays one tap away at every scroll position. */}
      <View style={styles.header}>
        <SheetCloseButton label={t('common.close')} onPress={onClose} />
      </View>
      <Sheet.ScrollView ref={scrollRef} style={styles.container}>
        <View ref={contentRef} collapsable={false}>
          <BuildingHeader building={data.building} />
          {sections}
          <View style={{ height: SHEET_CONTENT_BOTTOM + bottomInset }} />
        </View>
      </Sheet.ScrollView>
    </>
  );
}

const useStyles = createThemedStyles(() => ({
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: SdsSpacing.x4,
    paddingBottom: SdsSpacing.x2,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
}));
