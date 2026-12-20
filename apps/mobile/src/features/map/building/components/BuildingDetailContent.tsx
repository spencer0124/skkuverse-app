import { useEffect } from 'react';
import { View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { SdsSpacing, getLocalizedText } from '@skkuverse/shared';
import { Loader, Sheet, createThemedStyles } from '@skkuverse/sds';
import { logBuildingView } from '@/platform/analytics';
import type { BuildingDetailSource } from '@/platform/analytics.types';
import { useAppLanguage } from '../../useAppLanguage';
import { useBuildingDetail } from '../useBuildingDetail';
import { BuildingHeader } from './BuildingHeader';
import { BuildingDetailView, type BuildingDetailViewProps } from './BuildingDetailView';

interface BuildingDetailContentProps {
  skkuId: number;
  highlightSpaceCd?: string;
  highlightFloor?: string;
  source: BuildingDetailSource;
  onConnectionTap: (targetSkkuId: number, toFloor?: string) => void;
  onClose: () => void;
  /** WHY: called before pushing the floor map, so a card can dismiss itself first. */
  onNavigateAway?: () => void;
  onOpenCalendar: () => void;
  onAction?: BuildingDetailViewProps['onAction'];
  /** WHY: a sheet below its top detent locks its list, and a view holds the list through `holdListAt` there. */
  listScrolls?: boolean;
  holdListAt?: (y: number) => void;
  /** WHY: a sheet that can rise to a page hands its progress to the header and a way to raise it to the search. */
  pageProgress?: SharedValue<number>;
  raiseToPage?: () => void;
}

export function BuildingDetailContent({
  skkuId,
  highlightSpaceCd,
  highlightFloor,
  source,
  onConnectionTap,
  onClose,
  onNavigateAway,
  onOpenCalendar,
  onAction,
  listScrolls = true,
  holdListAt,
  pageProgress,
  raiseToPage,
}: BuildingDetailContentProps) {
  const styles = useStyles();
  const { data } = useBuildingDetail(skkuId);
  const lang = useAppLanguage();

  // WHY: no logScreenView; GA4 treats screen_view as the current screen, and a sheet would leave it stuck
  // after closing, since the pathname does not change. `building_view` records the sheet.
  useEffect(() => {
    if (!data) return;
    logBuildingView({
      skkuId: data.building.skkuId,
      buildingName: getLocalizedText(data.building.name, lang),
      campus: data.building.campus,
      source,
    });
  }, [data?.building.skkuId]); // eslint-disable-line react-hooks/exhaustive-deps -- one view per building, not per refetch or language change

  if (!data) {
    return (
      <View style={styles.frame}>
        <BuildingHeader building={null} pageProgress={pageProgress} onClose={onClose} />
        <Sheet.ScrollView style={styles.container}>
          <View style={styles.loading}>
            <Loader size="small" tone="neutral" />
          </View>
        </Sheet.ScrollView>
      </View>
    );
  }

  // WHY: keyed, so a new building or highlight mounts the stateful sections fresh and no frame shows the previous one's state.
  return (
    <BuildingDetailView
      key={`${skkuId}:${highlightSpaceCd ?? ''}:${highlightFloor ?? ''}`}
      data={data}
      skkuId={skkuId}
      highlightSpaceCd={highlightSpaceCd}
      highlightFloor={highlightFloor}
      onConnectionTap={onConnectionTap}
      onClose={onClose}
      onNavigateAway={onNavigateAway}
      onOpenCalendar={onOpenCalendar}
      onAction={onAction}
      listScrolls={listScrolls}
      holdListAt={holdListAt}
      pageProgress={pageProgress}
      raiseToPage={raiseToPage}
    />
  );
}

const useStyles = createThemedStyles(() => ({
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  container: {
    flex: 1,
  },
  loading: {
    padding: SdsSpacing.x10,
    alignItems: 'center',
  },
}));
