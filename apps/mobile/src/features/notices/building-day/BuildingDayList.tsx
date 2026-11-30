import { View } from 'react-native';
import { SdsSpacing, type Campus } from '@skkuverse/shared';
import { ListHeader, Loader, Txt, createThemedStyles } from '@skkuverse/sds';
import { BuildingDayRow } from './components/BuildingDayRow';
import { useCampusDayNotices } from './useCampusDayNotices';

export function BuildingDayList({ campus }: { campus: Campus }) {
  const styles = useStyles();
  const { title, state, rows, emptyText, failedText, onOpenRow } = useCampusDayNotices(campus);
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
      {rows.map((row) => (
        <BuildingDayRow key={row.key} row={row} onOpen={onOpenRow} />
      ))}
    </>
  );
}

const useStyles = createThemedStyles(() => ({
  loading: { padding: SdsSpacing.x10, alignItems: 'center' },
  line: { paddingHorizontal: SdsSpacing.x6, paddingVertical: SdsSpacing.x2 },
}));
