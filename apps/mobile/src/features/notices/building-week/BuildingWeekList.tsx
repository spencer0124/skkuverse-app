import { View } from 'react-native';
import { SdsSpacing, type Campus } from '@skkuverse/shared';
import { ListHeader, ListRow, Loader, Txt, createThemedStyles } from '@skkuverse/sds';
import { BuildingWeekRow } from './components/BuildingWeekRow';
import { useCampusWeekNotices } from './useCampusWeekNotices';

interface BuildingWeekListProps {
  campus: Campus;
  onOpenBuilding: (skkuId: number) => void;
}

export function BuildingWeekList({ campus, onOpenBuilding }: BuildingWeekListProps) {
  const styles = useStyles();
  const { title, state, buildings, emptyText, failedText, onOpenRow } = useCampusWeekNotices(campus);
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
        <View key={building.skkuId} style={styles.group}>
          <ListRow
            verticalPadding="xsmall"
            withArrow
            accessibilityRole="button"
            onPress={() => onOpenBuilding(building.skkuId)}
            contents={
              <View style={styles.header}>
                <Txt typography="t5" fontWeight="bold" numberOfLines={1} style={styles.name}>
                  {building.name}
                </Txt>
                <Txt typography="t4" color="neutralMuted">
                  {building.count}
                </Txt>
              </View>
            }
          />
          {building.rows.map((row) => (
            <BuildingWeekRow key={row.key} row={row} onOpen={onOpenRow} />
          ))}
          {building.moreText !== null ? (
            <ListRow
              verticalPadding="xsmall"
              accessibilityRole="button"
              onPress={() => onOpenBuilding(building.skkuId)}
              contents={
                <Txt typography="t3" color="neutralSubtle">
                  {building.moreText}
                </Txt>
              }
            />
          ) : null}
        </View>
      ))}
    </>
  );
}

const useStyles = createThemedStyles(() => ({
  loading: { padding: SdsSpacing.x10, alignItems: 'center' },
  line: { paddingHorizontal: SdsSpacing.x6, paddingVertical: SdsSpacing.x2 },
  group: { marginBottom: SdsSpacing.x3 },
  header: { flexDirection: 'row', alignItems: 'baseline', gap: SdsSpacing.x2 },
  name: { flexShrink: 1 },
}));
