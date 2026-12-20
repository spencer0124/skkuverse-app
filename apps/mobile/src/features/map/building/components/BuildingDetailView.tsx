import { useCallback, useMemo, useRef } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { SdsDuration, SdsSpacing, useT } from '@skkuverse/shared';
import { Pressable, Sheet, createThemedStyles, useSheetBottomInset } from '@skkuverse/sds';
import { BuildingWeekCalendar } from '@/features/notices/building-week/BuildingWeekCalendar';
import { openBuildingCalendar } from '@/features/notices/building-week/building-week.service';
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
import { InsideSearchBar } from './InsideSearchBar';
import { InsideSearchResults } from './InsideSearchResults';
import { SECTION_TITLE_KEYS, visibleSections, type SectionId } from './building-sections.rules';
import { buildingTitleOf } from './building-title.rules';
import { toFacilityRows } from './facilities.rules';
import { hsscNameOf } from './indoor-map.rules';
import type { InsideHit } from './inside-search.rules';
import { SectionChips } from './SectionChips';
import { useFloorGuideState } from './useFloorGuideState';
import { useInsideSearchState } from './useInsideSearchState';
import { useKeyboardHeight } from './useKeyboardHeight';
import { useSectionSpy } from './useSectionSpy';
import { useSheetListScroll } from './useSheetListScroll';

/** WHY: a room or floor row scrolls to this far under the top edge, so it does not sit against it. */
const FOCUS_MARGIN = SdsSpacing.x4;

export type BuildingSheetAction = 'section' | 'search';

export interface BuildingDetailViewProps {
  data: BuildingDetail;
  skkuId: number;
  highlightSpaceCd?: string;
  highlightFloor?: string;
  onConnectionTap: (targetSkkuId: number, toFloor?: string) => void;
  onClose: () => void;
  /** WHY: called before pushing the floor map, so a card can dismiss itself first. */
  onNavigateAway?: () => void;
  /** WHY: called before the building's calendar page opens, so a card can log it or dismiss itself first. */
  onOpenCalendar: () => void;
  /** WHY: only the sheet in the shared map logs what a reader does, so the native card passes none. */
  onAction?: (action: BuildingSheetAction, target: string) => void;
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
  onAction,
  listScrolls,
  holdListAt,
}: BuildingDetailViewProps) {
  const styles = useStyles();
  const lang = useAppLanguage();
  const { t } = useT();
  const bottomInset = useSheetBottomInset();
  const keyboardHeight = useKeyboardHeight();
  const router = useRouter();
  const { scrollRef, scrollToY } = useSheetListScroll(listScrolls, holdListAt);
  const contentRef = useRef<View>(null);
  const guide = useFloorGuideState(data, lang, { spaceCd: highlightSpaceCd, floor: highlightFloor });
  const { consumeFocus, reveal } = guide;
  const search = useInsideSearchState(skkuId, data.floors, lang);
  const { rows: weekRows, onOpenRow } = useBuildingWeekNotices(skkuId);

  const { campus, name } = data.building;
  const hsscName = useMemo(() => hsscNameOf(campus, name.ko), [campus, name.ko]);
  const facilityRows = useMemo(() => toFacilityRows(data.facilities, data.floors, lang), [data.facilities, data.floors, lang]);

  const hasCalendar = weekRows.length > 0;
  const onHsscMap = hsscName !== null;
  const hasFloors = guide.rows.length > 0;
  const hasFacilities = facilityRows.length > 0;
  const sections = useMemo(
    () => visibleSections({ hasCalendar, onHsscMap, hasFloors, hasFacilities }),
    [hasCalendar, onHsscMap, hasFloors, hasFacilities],
  );

  const scrollCollapse = useSharedValue(0);
  const searchCollapse = useSharedValue(0);
  const collapse = useDerivedValue(() => Math.max(scrollCollapse.get(), searchCollapse.get()));
  const divider = useAnimatedStyle(() => ({ opacity: collapse.get() }));
  const trailing = SHEET_CONTENT_BOTTOM + bottomInset;
  const spy = useSectionSpy(sections, scrollToY, scrollCollapse, trailing);

  const handleOpenCalendar = useCallback(() => {
    onOpenCalendar();
    openBuildingCalendar(skkuId, buildingTitleOf(data.building, lang));
  }, [onOpenCalendar, skkuId, data.building, lang]);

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

  const handleFocusMeasured = useCallback(
    (y: number, nonce: number) => {
      scrollToY(Math.max(0, y - FOCUS_MARGIN));
      consumeFocus(nonce);
    },
    [scrollToY, consumeFocus],
  );

  const { jumpTo } = spy;
  const handleChipSelect = useCallback(
    (id: SectionId) => {
      onAction?.('section', id);
      jumpTo(id);
    },
    [onAction, jumpTo],
  );

  const { start, cancel } = search;
  const handleSearchStart = useCallback(() => {
    onAction?.('search', 'open');
    start();
    scrollToY(0);
    searchCollapse.set(withTiming(1, { duration: SdsDuration.fast }));
  }, [onAction, start, scrollToY, searchCollapse]);
  const handleSearchCancel = useCallback(() => {
    Keyboard.dismiss();
    cancel();
    searchCollapse.set(withTiming(0, { duration: SdsDuration.fast }));
  }, [cancel, searchCollapse]);
  const handleSelectHit = useCallback(
    (hit: InsideHit) => {
      if (hit.target === null) return;
      onAction?.('search', hit.kind);
      handleSearchCancel();
      reveal(hit.target.floorIndex, hit.target.spaceCd);
    },
    [onAction, handleSearchCancel, reveal],
  );

  const showsResults = search.searching && search.view !== 'idle';
  const dimsList = search.searching && search.view === 'idle';

  const bodyOf = (id: SectionId) => {
    switch (id) {
      case 'calendar':
        return <BuildingWeekCalendar rows={weekRows} onOpenRow={onOpenRow} onShowAll={handleOpenCalendar} />;
      case 'indoorMap':
        return hsscName === null ? null : (
          <IndoorMapSection
            hsscName={hsscName}
            connections={data.connections}
            onOpenMap={handleOpenMap}
            onConnectionTap={onConnectionTap}
          />
        );
      case 'floors':
        return (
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
        );
      case 'facilities':
        return <FacilitiesSection rows={facilityRows} />;
      case 'accessibility':
        return <AccessibilitySection accessibility={data.building.accessibility} />;
      case 'info':
        return <BuildingInfoSection building={data.building} />;
    }
  };

  return (
    <View style={styles.frame}>
      <BuildingHeader building={data.building} collapse={collapse} onClose={onClose} />
      {search.searching ? (
        <InsideSearchBar value={search.text} onChangeText={search.onChangeText} onCancel={handleSearchCancel} />
      ) : (
        <SectionChips sections={sections} activeId={spy.activeId} onSelect={handleChipSelect} onSearch={handleSearchStart} />
      )}
      <Animated.View pointerEvents="none" style={[styles.divider, divider]} />
      <View style={styles.body}>
        <Sheet.ScrollView
          ref={scrollRef}
          onScroll={spy.onScroll}
          onScrollBeginDrag={spy.onScrollBeginDrag}
          onContentSizeChange={spy.onContentSizeChange}
          onLayout={spy.onViewportLayout}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          style={styles.scroll}
        >
          <View ref={contentRef} collapsable={false}>
            <View style={showsResults ? styles.hidden : undefined}>
              {sections.map((id, index) => (
                <BuildingSection key={id} title={t(SECTION_TITLE_KEYS[id])} isFirst={index === 0} onLayout={spy.onSectionLayout(id)}>
                  {bodyOf(id)}
                </BuildingSection>
              ))}
              <View style={{ height: spy.bottomSpacer }} />
            </View>
            {showsResults && search.view !== 'idle' && (
              <InsideSearchResults view={search.view} groups={search.groups} onSelect={handleSelectHit} />
            )}
            <View style={{ height: trailing + (search.searching ? keyboardHeight : 0) }} />
          </View>
        </Sheet.ScrollView>
        {dimsList && (
          <Pressable bg="transparent" feedback="none" onPress={handleSearchCancel} style={StyleSheet.absoluteFill}>
            <View pointerEvents="none" style={styles.scrim} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: color.stroke.neutralSubtle,
  },
  body: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  hidden: {
    display: 'none',
  },
  scrim: {
    flex: 1,
    backgroundColor: color.bg.overlayMuted,
  },
}));
