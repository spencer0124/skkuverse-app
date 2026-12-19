import { View } from 'react-native';
import { SdsRadius, hexToColor } from '@skkuverse/shared';
import { Txt, createThemedStyles, useSemanticColors, useSurface } from '@skkuverse/sds';
import { HSSC_BUILDING_LINE_COLORS } from '@/features/hssc/building-line-colors.constants';

const RING_WIDTH = 3;

interface BuildingRingProps {
  /** WHY: the floor map's name for the building, or null for one it does not draw, which takes the neutral outline. */
  hsscName: string | null;
  displayNo: string;
  size: 'regular' | 'small';
}

export function BuildingRing({ hsscName, displayNo, size }: BuildingRingProps) {
  const styles = useStyles();
  const color = useSemanticColors();
  const surface = useSurface();
  const ringColor = hexToColor(hsscName === null ? undefined : HSSC_BUILDING_LINE_COLORS[hsscName], color.stroke.neutralWeak);

  return (
    <View
      style={[
        styles.ring,
        size === 'regular' ? styles.regular : styles.small,
        { borderColor: ringColor, backgroundColor: surface === 'glass' ? color.bg.transparent : color.bg.layerDefault },
      ]}
    >
      <Txt typography={size === 'regular' ? 't3' : 't2'} fontWeight="bold" color="neutral" numberOfLines={1}>
        {displayNo}
      </Txt>
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  ring: {
    borderRadius: SdsRadius.full,
    borderWidth: RING_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regular: { width: 30, height: 30 },
  small: { width: 26, height: 26 },
}));
