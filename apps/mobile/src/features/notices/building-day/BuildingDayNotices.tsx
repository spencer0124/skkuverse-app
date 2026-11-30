import { View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { ListHeader, createThemedStyles } from '@skkuverse/sds';
import { BuildingDayRow } from './components/BuildingDayRow';
import { useBuildingDayNotices } from './useBuildingDayNotices';

export function BuildingDayNotices({ skkuId }: { skkuId: number }) {
  const styles = useStyles();
  const { title, rows, onOpenRow } = useBuildingDayNotices(skkuId);
  if (rows.length === 0) return null;
  return (
    <>
      <View style={styles.divider} />
      <ListHeader
        title={
          <ListHeader.TitleParagraph typography="t7" fontWeight="bold">
            {title}
          </ListHeader.TitleParagraph>
        }
      />
      {rows.map((row) => (
        <BuildingDayRow key={row.key} row={row} onOpen={onOpenRow} />
      ))}
    </>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  divider: {
    height: SdsSpacing.x2,
    backgroundColor: color.bg.neutralMuted,
    marginTop: SdsSpacing.x5,
  },
}));
