import { View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { ListHeader, createThemedStyles } from '@skkuverse/sds';
import { BuildingDayRow } from './components/BuildingDayRow';
import { useBuildingDayNotices } from './useBuildingDayNotices';

export function BuildingDayNotices({ skkuId }: { skkuId: number }) {
  const styles = useStyles();
  const { title, sections, onOpenRow } = useBuildingDayNotices(skkuId);
  if (sections.length === 0) return null;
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
      {sections.map((section) => (
        <View key={section.part}>
          {section.label !== null ? (
            <ListHeader
              title={
                <ListHeader.TitleParagraph typography="t4" fontWeight="semiBold" color="neutralSubtle">
                  {section.label}
                </ListHeader.TitleParagraph>
              }
            />
          ) : null}
          {section.rows.map((row) => (
            <BuildingDayRow key={row.key} row={row} onOpen={onOpenRow} />
          ))}
        </View>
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
