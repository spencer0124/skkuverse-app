import { useCallback, useMemo, useRef } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { MapTrifoldIcon } from 'phosphor-react-native';
import { SdsRadius, SdsSpacing, getLocalizedText, useT } from '@skkuverse/shared';
import {
  ListRow,
  Sheet,
  SheetCloseButton,
  createThemedStyles,
  useSemanticColors,
  useSheetBottomInset,
} from '@skkuverse/sds';
import { getHsscBuildingName } from '@/features/hssc/building-names.constants';
import { BuildingWeekNotices } from '@/features/notices/building-week/BuildingWeekNotices';
import { logConnectionMapOpen, logFloorExpand } from '@/platform/analytics';
import { SHEET_CONTENT_BOTTOM } from '../../sheet-detents.constants';
import { useAppLanguage } from '../../useAppLanguage';
import type { BuildingDetail } from '../building.types';
import { AccessibilitySection } from './AccessibilitySection';
import { BuildingDescription } from './BuildingDescription';
import { BuildingHeader } from './BuildingHeader';
import { BuildingSection } from './BuildingSection';
import { ConnectionsSection } from './ConnectionsSection';
import { FacilitiesSection } from './FacilitiesSection';
import { toFacilityRows } from './facilities.rules';
import { FloorGuide } from './FloorGuide';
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
  listScrolls,
  holdListAt,
}: BuildingDetailViewProps) {
  const styles = useStyles();
  const color = useSemanticColors();
  const lang = useAppLanguage();
  const { t } = useT();
  const bottomInset = useSheetBottomInset();
  const router = useRouter();
  const { scrollRef, scrollToY } = useSheetListScroll(listScrolls, holdListAt);
  const contentRef = useRef<View>(null);
  const guide = useFloorGuideState(data, lang, { spaceCd: highlightSpaceCd, floor: highlightFloor });

  const facilityRows = useMemo(() => toFacilityRows(data.facilities, data.floors, lang), [data.facilities, data.floors, lang]);
  const description = data.building.description ? getLocalizedText(data.building.description, lang) : null;
  const hsscMapName = useMemo(() => getHsscBuildingName(getLocalizedText(data.building.name, 'ko')), [data.building.name]);

  const handleFloorMapPress = useCallback(() => {
    if (!hsscMapName) return;
    logConnectionMapOpen('hssc');
    onNavigateAway?.();
    router.push(`/map/hssc?building=${encodeURIComponent(hsscMapName)}` as never);
  }, [hsscMapName, onNavigateAway, router]);

  const handleToggleFloor = useCallback(
    (index: number) => {
      guide.toggle(index);
      if (guide.expandedIndex !== index) logFloorExpand(skkuId, data.floors[index]?.floor.ko ?? '');
    },
    [guide, skkuId, data.floors],
  );

  const handleFocusMeasured = useCallback((y: number) => scrollToY(Math.max(0, y - FOCUS_MARGIN)), [scrollToY]);

  return (
    <>
      {/* WHY: the X sits beside the scroll view so closing stays one tap away at every scroll position. */}
      <View style={styles.header}>
        <SheetCloseButton label={t('common.close')} onPress={onClose} />
      </View>
      <Sheet.ScrollView ref={scrollRef} style={styles.container}>
        <View ref={contentRef} collapsable={false}>
          <BuildingHeader building={data.building} />

          <BuildingWeekNotices skkuId={skkuId} />

          {description && (
            <BuildingSection title={t('building.buildingInfo')}>
              <BuildingDescription description={description} />
            </BuildingSection>
          )}

          {guide.rows.length > 0 && (
            <BuildingSection title={t('building.floorGuide')}>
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
          )}

          {facilityRows.length > 0 && (
            <BuildingSection title={t('building.facilities')}>
              <FacilitiesSection rows={facilityRows} />
            </BuildingSection>
          )}

          <BuildingSection title={t('building.accessibility')}>
            <AccessibilitySection accessibility={data.building.accessibility} />
          </BuildingSection>

          {(data.connections.length > 0 || hsscMapName) && (
            <BuildingSection title={t('building.connectedBuildings')}>
              {hsscMapName && (
                <ListRow
                  left={
                    <View style={styles.floorMapIcon}>
                      <MapTrifoldIcon size={20} color={color.fg.brand} />
                    </View>
                  }
                  contents={
                    <ListRow.Texts layout="2RowTypeE" top={t('building.floorMap')} bottom={t('building.floorMapDesc')} />
                  }
                  withArrow
                  verticalPadding="small"
                  onPress={handleFloorMapPress}
                />
              )}
              {data.connections.length > 0 && (
                <ConnectionsSection connections={data.connections} onConnectionTap={onConnectionTap} />
              )}
            </BuildingSection>
          )}

          <View style={{ height: SHEET_CONTENT_BOTTOM + bottomInset }} />
        </View>
      </Sheet.ScrollView>
    </>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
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
  floorMapIcon: {
    width: 40,
    height: 40,
    borderRadius: SdsRadius.r2_5,
    backgroundColor: color.bg.brandWeak,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
