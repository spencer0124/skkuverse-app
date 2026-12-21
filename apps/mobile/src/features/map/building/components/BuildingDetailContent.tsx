import { useEffect, useEffectEvent } from 'react';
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
  onNavigateAway?: () => void;
  onOpenCalendar: () => void;
  onAction?: BuildingDetailViewProps['onAction'];
  listScrolls?: boolean;
  holdListAt?: (y: number) => void;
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

  const logView = useEffectEvent(() => {
    if (!data) return;
    logBuildingView({
      skkuId: data.building.skkuId,
      buildingName: getLocalizedText(data.building.name, lang),
      campus: data.building.campus,
      source,
    });
  });
  const viewedSkkuId = data?.building.skkuId;
  useEffect(() => {
    logView();
  }, [viewedSkkuId]);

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
