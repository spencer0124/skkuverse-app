import { View } from 'react-native';
import { SdsSpacing, getLocalizedText } from '@skkuverse/shared';
import { Txt, createThemedStyles } from '@skkuverse/sds';
import { useAppLanguage } from '../../useAppLanguage';
import type { Building } from '../building.types';
import { BuildingRing } from './BuildingRing';

export function BuildingHeader({ building }: { building: Building }) {
  const styles = useStyles();
  const lang = useAppLanguage();
  const title = `${building.campusLabel} ${getLocalizedText(building.name, lang)}`;

  return (
    <View style={styles.container}>
      {building.displayNo ? <BuildingRing nameKo={building.name.ko} displayNo={building.displayNo} size="regular" /> : null}
      <Txt typography="t10" fontWeight="bold" color="neutral" numberOfLines={2} style={styles.title} accessibilityRole="header">
        {title}
      </Txt>
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.x5,
    paddingTop: SdsSpacing.x2,
    paddingBottom: SdsSpacing.x2,
  },
  title: {
    flex: 1,
  },
}));
