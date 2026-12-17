import { useRef, useState, useCallback } from 'react';
import { Animated, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BannerAd,
  BannerAdSize,
  useForeground,
} from 'react-native-google-mobile-ads';
import { useAdsReady } from './useAdsReady';
import { useBannerSlotHeight } from './useBannerSlotHeight';

// eslint-disable-next-line sds/no-handbuilt-part -- an AdMob banner ad, not a callout
export function AdaptiveBanner({ unitId }: { unitId: string }) {
  const bannerRef = useRef<BannerAd>(null);
  const insets = useSafeAreaInsets();
  const [bannerHeight, setBannerHeight] = useState(useBannerSlotHeight());
  const [opacity] = useState(() => new Animated.Value(0));
  const adsReady = useAdsReady();

  // QUIRK(ios): the banner's WKWebView can suspend in the background, so a foreground reloads it.
  useForeground(() => {
    Platform.OS === 'ios' && bannerRef.current?.load();
  });

  const handleAdLoaded = useCallback(
    (dimensions: { width: number; height: number }) => {
      // QUIRK(google-mobile-ads): Android converts whole pixels back to dp, so a 61 dp banner can report 60.95.
      const height = Math.round(dimensions.height);
      if (height && height !== bannerHeight) setBannerHeight(height);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }).start();
    },
    [bannerHeight, opacity],
  );

  return (
    <View style={{ height: bannerHeight + insets.bottom, paddingBottom: insets.bottom }}>
      <Animated.View style={{ flex: 1, opacity }}>
        {adsReady && (
          <BannerAd
            ref={bannerRef}
            unitId={unitId}
            size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
            onAdLoaded={(dimensions) => {
              if (__DEV__) console.log('[AdMob] Banner loaded:', unitId, dimensions);
              handleAdLoaded(dimensions);
            }}
            onAdFailedToLoad={(error) => {
              if (__DEV__) console.log('[AdMob] Banner failed:', unitId, error.message);
            }}
          />
        )}
      </Animated.View>
    </View>
  );
}
