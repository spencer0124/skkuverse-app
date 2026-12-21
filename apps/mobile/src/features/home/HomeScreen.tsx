import { useCallback, useRef } from 'react';
import {
  Platform,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { SdsSpacing } from '@skkuverse/shared';
import { Txt, createThemedStyles } from '@skkuverse/sds';
import { TossfaceButtonGrid } from '@/components/TossfaceButtonGrid';
import { useScrollToTopOnRetap } from '@/components/useScrollToTopOnRetap';
import { useTabBarInset } from '@/components/useTabBarInset';
import { useMinimizeOnScroll } from '@/components/useTabBarMinimize';
import { MiniAppFeedSection } from '@/features/web/feed/MiniAppFeedSection';
import { HomeHallOfFame } from '@/features/games/leaderboard/HomeHallOfFame';
import { HomeBannerCarousel } from './components/HomeBannerCarousel';
import { homeBottomRoom } from './home.rules';
import { useHome, type HomeScreenPressableSection } from './useHome';

const SCROLLVIEW_ADDS_HEADER_INSET = Platform.OS === 'ios' && isLiquidGlassAvailable();
const NEEDS_MANUAL_HEADER_INSET = Platform.OS === 'ios' && !SCROLLVIEW_ADDS_HEADER_INSET;

export function HomeScreen() {
  const styles = useStyles();
  const { sections } = useHome();
  const headerHeight = useHeaderHeight();
  const scrollTopInset = (NEEDS_MANUAL_HEADER_INSET ? headerHeight : 0) + 16;
  const tabBarInset = useTabBarInset();
  const safeBottom = useSafeAreaInsets().bottom;
  const bottom = homeBottomRoom({ automaticInsets: SCROLLVIEW_ADDS_HEADER_INSET, tabBarInset, safeBottom });

  const restOffset = SCROLLVIEW_ADDS_HEADER_INSET ? -headerHeight : 0;
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollToTop = useCallback(() => {
    scrollRef.current?.scrollTo({ y: restOffset, animated: true });
  }, [restOffset]);
  useScrollToTopOnRetap('home', scrollToTop);

  const minimizeTabBar = useMinimizeOnScroll({ topInset: -restOffset });

  return (
    <Animated.ScrollView
      ref={scrollRef}
      style={styles.container}
      contentInsetAdjustmentBehavior={SCROLLVIEW_ADDS_HEADER_INSET ? 'automatic' : undefined}
      contentContainerStyle={[
        { paddingTop: scrollTopInset, paddingBottom: bottom.paddingBottom },
      ]}
      showsVerticalScrollIndicator={false}
      onScroll={minimizeTabBar}
      scrollEventThrottle={16}
    >
      {sections.map((section) => renderSection(section, styles))}

      {bottom.spacer > 0 ? <View style={{ height: bottom.spacer }} /> : null}
    </Animated.ScrollView>
  );
}

function renderSection(section: HomeScreenPressableSection, styles: ReturnType<typeof useStyles>) {
  switch (section.kind) {
    case 'banner':
      return <HomeBannerCarousel key={section.key} carousel={section.carousel} />;
    case 'feed':
      return <MiniAppFeedSection key={section.key} miniAppId={section.feed.miniAppId} title={section.feed.title} />;
    case 'hall':
      return <HomeHallOfFame key={section.key} gameIds={section.gameIds} />;
    case 'grid':
      return (
        <View key={section.key} style={styles.gridWrap}>
          {section.title ? (
            <View style={styles.sectionHeader}>
              <Txt typography="t9" fontWeight="bold" color="neutral">
                {section.title}
              </Txt>
            </View>
          ) : null}
          <TossfaceButtonGrid items={section.tiles} />
        </View>
      );
  }
}

const useStyles = createThemedStyles(({ color }) => ({
  container: {
    flex: 1,
    backgroundColor: color.bg.layerBasement,
  },
  gridWrap: {
    marginBottom: SdsSpacing.x6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SdsSpacing.x5,
    marginBottom: SdsSpacing.x3,
  },
}));
