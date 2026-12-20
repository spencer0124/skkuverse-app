import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { SdsSpacing, SdsTypeScale, useT } from '@skkuverse/shared';
import { SheetCloseButton, Txt, createThemedStyles } from '@skkuverse/sds';
import { useAppLanguage } from '../../useAppLanguage';
import type { Building } from '../building.types';
import { BuildingRing } from './BuildingRing';
import { buildingTitleOf } from './building-title.rules';
import { hsscNameOf } from './indoor-map.rules';

const PAGE_TITLE_SCALE = SdsTypeScale.t6.fontSize / SdsTypeScale.t10.fontSize;
const PAGE_RING_SCALE = 26 / 30;

interface BuildingHeaderProps {
  /** WHY: null while the detail loads, so the loading header is this one with its ring and title left out and nothing moves when they arrive. */
  building: Building | null;
  /** WHY: 0 below the sheet's page and 1 on it, as the line sheet's header reads it; a card that never reaches a page passes none. */
  pageProgress?: SharedValue<number>;
  onClose: () => void;
}

export function BuildingHeader({ building, pageProgress, onClose }: BuildingHeaderProps) {
  const styles = useStyles();
  const lang = useAppLanguage();
  const { t } = useT();
  const still = useSharedValue(0);
  const progress = pageProgress ?? still;
  const compactHeader = useAnimatedStyle(() => ({ paddingBottom: SdsSpacing.x2 * (1 - progress.get()) }));
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - PAGE_RING_SCALE) * progress.get() }],
  }));
  const titleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - PAGE_TITLE_SCALE) * progress.get() }],
  }));

  return (
    <Animated.View style={[styles.container, compactHeader]}>
      {building?.displayNo ? (
        <Animated.View style={[styles.ring, ringStyle]}>
          <BuildingRing hsscName={hsscNameOf(building.campus, building.name.ko)} displayNo={building.displayNo} size="regular" />
        </Animated.View>
      ) : null}
      <Animated.View style={[styles.title, titleStyle]}>
        {building ? (
          <Txt typography="t10" fontWeight="bold" color="neutral" numberOfLines={2} accessibilityRole="header">
            {buildingTitleOf(building, lang)}
          </Txt>
        ) : null}
      </Animated.View>
      <SheetCloseButton label={t('common.close')} onPress={onClose} />
    </Animated.View>
  );
}

const useStyles = createThemedStyles(() => ({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.x5,
    paddingTop: SdsSpacing.x1,
  },
  ring: {
    transformOrigin: 'left center',
  },
  title: {
    flex: 1,
    transformOrigin: 'left center',
  },
}));
