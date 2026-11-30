import { View } from 'react-native';
import { SdsSpacing, type Campus } from '@skkuverse/shared';
import { ListHeader, ListRow, Loader, Txt, createThemedStyles } from '@skkuverse/sds';
import { useCampusWeekNotices } from './useCampusWeekNotices';

interface BuildingWeekListProps {
  campus: Campus;
  onOpenBuilding: (skkuId: number) => void;
}

export function BuildingWeekList({ campus, onOpenBuilding }: BuildingWeekListProps) {
  const styles = useStyles();
  const { title, state, buildings, emptyText, failedText } = useCampusWeekNotices(campus);
  return (
    <>
      <ListHeader
        title={
          <ListHeader.TitleParagraph typography="t7" fontWeight="bold">
            {title}
          </ListHeader.TitleParagraph>
        }
      />
      {state === 'loading' ? (
        <View style={styles.loading}>
          <Loader size="small" tone="neutral" />
        </View>
      ) : null}
      {state === 'empty' || state === 'failed' ? (
        <Txt typography="t4" color="neutralSubtle" style={styles.line}>
          {state === 'empty' ? emptyText : failedText}
        </Txt>
      ) : null}
      {buildings.map((building) => (
        <ListRow
          key={building.skkuId}
          verticalPadding="xsmall"
          withArrow
          accessibilityRole="button"
          onPress={() => onOpenBuilding(building.skkuId)}
          contents={
            <View style={styles.texts}>
              <Txt typography="t5" fontWeight="semiBold" numberOfLines={1}>
                {building.name}
              </Txt>
              <Txt typography="t3" color="neutralSubtle" numberOfLines={1}>
                {building.countText}
                {' · '}
                {building.todayText !== null ? (
                  <Txt typography="t3" fontWeight="semiBold" color="brand">
                    {building.todayText}
                    {' '}
                  </Txt>
                ) : null}
                {building.nearestTitle}
              </Txt>
            </View>
          }
        />
      ))}
    </>
  );
}

const useStyles = createThemedStyles(() => ({
  loading: { padding: SdsSpacing.x10, alignItems: 'center' },
  line: { paddingHorizontal: SdsSpacing.x6, paddingVertical: SdsSpacing.x2 },
  texts: { gap: SdsSpacing.x0_5 },
}));
