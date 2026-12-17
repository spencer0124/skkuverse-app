import { Platform, useWindowDimensions } from 'react-native';
import { bannerSlotHeight } from './banner.rules';

export function useBannerSlotHeight(): number {
  return bannerSlotHeight(Platform.OS, useWindowDimensions());
}
