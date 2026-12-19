import { View } from 'react-native';
import { SdsRadius, SdsSpacing, getLocalizedText, hexToColor } from '@skkuverse/shared';
import { Txt, createThemedStyles, useSemanticColors, useSurface } from '@skkuverse/sds';
import { HSSC_BUILDING_LINE_COLORS } from '@/features/hssc/building-line-colors.constants';
import { getHsscBuildingName } from '@/features/hssc/building-names.constants';
import { useAppLanguage } from '../../useAppLanguage';
import type { Building } from '../building.types';

const RING_SIZE = 30;
const RING_WIDTH = 3;

/** WHY: a building on the HSSC floor map wears its line's color, and any other the neutral outline. */
export function BuildingHeader({ building }: { building: Building }) {
  const styles = useStyles();
  const color = useSemanticColors();
  const surface = useSurface();
  const lang = useAppLanguage();
  const hsscName = getHsscBuildingName(building.name.ko);
  const ringColor = hexToColor(hsscName === null ? undefined : HSSC_BUILDING_LINE_COLORS[hsscName], color.stroke.neutralWeak);
  const title = `${building.campusLabel} ${getLocalizedText(building.name, lang)}`;

  return (
    <View style={styles.container}>
      {building.displayNo ? (
        <View
          style={[
            styles.ring,
            { borderColor: ringColor, backgroundColor: surface === 'glass' ? color.bg.transparent : color.bg.layerDefault },
          ]}
        >
          <Txt typography="t3" fontWeight="bold" color="neutral" numberOfLines={1}>
            {building.displayNo}
          </Txt>
        </View>
      ) : null}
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
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: SdsRadius.full,
    borderWidth: RING_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
  },
}));
