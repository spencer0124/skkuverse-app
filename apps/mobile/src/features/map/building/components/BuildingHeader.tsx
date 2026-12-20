import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { SdsSpacing, useT } from '@skkuverse/shared';
import { SheetCloseButton, Txt, createThemedStyles } from '@skkuverse/sds';
import { useAppLanguage } from '../../useAppLanguage';
import type { Building } from '../building.types';
import { BuildingRing } from './BuildingRing';
import { buildingTitleOf } from './building-title.rules';
import { hsscNameOf } from './indoor-map.rules';

/** WHY: the title's size at the top is t10 and when compact t7; the ring goes from 30 to 26 pt. */
const TITLE_COMPACT_SCALE = 17 / 22;
const RING_COMPACT_SCALE = 26 / 30;

interface BuildingHeaderProps {
  building: Building;
  /** WHY: 0 at the top of the list and 1 once the header is compact; a search holds it at 1. */
  collapse: SharedValue<number>;
  onClose: () => void;
}

export function BuildingHeader({ building, collapse, onClose }: BuildingHeaderProps) {
  const styles = useStyles();
  const lang = useAppLanguage();
  const { t } = useT();
  const title = buildingTitleOf(building, lang);
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - RING_COMPACT_SCALE) * collapse.get() }],
  }));
  const titleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - TITLE_COMPACT_SCALE) * collapse.get() }],
  }));

  return (
    <View style={styles.container}>
      {building.displayNo ? (
        <Animated.View style={[styles.ring, ringStyle]}>
          <BuildingRing hsscName={hsscNameOf(building.campus, building.name.ko)} displayNo={building.displayNo} size="regular" />
        </Animated.View>
      ) : null}
      <Animated.View style={[styles.title, titleStyle]}>
        <Txt typography="t10" fontWeight="bold" color="neutral" numberOfLines={2} accessibilityRole="header">
          {title}
        </Txt>
      </Animated.View>
      <SheetCloseButton label={t('common.close')} onPress={onClose} />
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.x5,
    paddingTop: SdsSpacing.x1,
    paddingBottom: SdsSpacing.x2,
  },
  ring: {
    transformOrigin: 'left center',
  },
  title: {
    flex: 1,
    transformOrigin: 'left center',
  },
}));
