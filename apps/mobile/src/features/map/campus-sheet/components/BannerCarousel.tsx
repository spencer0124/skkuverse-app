import { useEffect, useState, type ReactNode } from 'react';
import {
  AppState,
  Modal,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router/react-navigation';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT, type BannerImage, SdsRadius, SdsSpacing } from '@skkuverse/shared';
import { handleSduiAction } from '@/features/web/web.service';
import { logSduiContentSelect } from '@/platform/analytics';
import { ColorSchemeProvider, Pressable, createThemedStyles } from '@skkuverse/sds';
import { SchemeStatusBar } from '@/components/SchemeStatusBar';
import { WIDGET_MAX_WIDTH } from '@/features/map/campus-sheet/campus-sheet.constants';
import type { SduiBannerCarousel } from '@/features/map/campus-sheet/campus-sheet.types';
import { useBannerRotation } from './useBannerRotation';

interface Props {
  section: SduiBannerCarousel;
}

const TAP_SLOP = 10;

const VIEWER_MARGIN = 24;

function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => sub.remove();
  }, []);
  return active;
}

export function BannerCarousel({ section }: Props) {
  const styles = useStyles();
  const { items } = section;
  const n = items.length;

  const [start] = useState(() => Math.floor(Math.random() * Math.max(n, 1)));
  const [viewing, setViewing] = useState<BannerImage | null>(null);

  const width = useSharedValue(0);
  const pressed = useSharedValue(0);
  const slotStyle = useAnimatedStyle(() => ({ opacity: 1 - pressed.value * 0.15 }));

  const focused = useIsFocused();
  const appActive = useAppActive();

  const canRotate = n > 1 && section.autoRotateSec > 0 && focused && appActive && viewing === null;
  const { step, position } = useBannerRotation(section.autoRotateSec, canRotate);

  const itemAt = (s: number) => items[(start + s) % n] as BannerImage;
  const current = n > 0 ? itemAt(step) : undefined;

  const onPress = () => {
    if (!current) return;
    logSduiContentSelect({ content_type: current.action ? 'sdui_banner' : 'sdui_banner_viewer', item_id: current.id });
    if (current.action) {
      handleSduiAction({ ...current.action, source: 'sdui' });
    } else {
      setViewing(current);
    }
  };

  const tap = Gesture.Tap()
    .maxDistance(TAP_SLOP)
    .onBegin(() => {
      pressed.value = 1;
    })
    .onFinalize(() => {
      pressed.value = 0;
    })
    .onEnd((_e, success) => {
      if (success) runOnJS(onPress)();
    });

  if (!current) return null;

  const onLayout = (e: LayoutChangeEvent) => {
    width.value = e.nativeEvent.layout.width;
  };

  const pagesBackToFront = n > 1 ? [step + 1, step] : [step];

  return (
    <>
      <GestureDetector gesture={tap}>
        <Animated.View
          style={[styles.slot, { aspectRatio: section.aspectRatio }, slotStyle]}
          onLayout={onLayout}
          accessible
          accessibilityRole={current.action ? 'button' : 'imagebutton'}
          accessibilityLabel={current.alt}
          onAccessibilityTap={onPress}
        >
          {pagesBackToFront.map((s) => (
            <Page key={s} step={s} item={itemAt(s)} position={position} width={width} />
          ))}
        </Animated.View>
      </GestureDetector>

      <BannerViewer
        item={viewing}
        aspectRatio={section.aspectRatio}
        onClose={() => setViewing(null)}
      />
    </>
  );
}

function Page({
  step,
  item,
  position,
  width,
}: {
  step: number;
  item: BannerImage;
  position: SharedValue<number>;
  width: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: (step - position.value) * width.value }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image
        source={{ uri: item.imageUrl }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        cachePolicy="memory-disk"
      />
    </Animated.View>
  );
}

function BannerViewer({
  item,
  aspectRatio,
  onClose,
}: {
  item: BannerImage | null;
  aspectRatio: number;
  onClose(): void;
}) {
  const styles = useStyles();
  const { t } = useT();

  return (
    <Modal
      visible={item !== null}
      animationType="fade"
      transparent
      statusBarTranslucent
      supportedOrientations={['portrait']}
      onRequestClose={onClose}
    >
      <ColorSchemeProvider colorMode="dark-only">
        <SchemeStatusBar />
        <ViewerBackdrop>
          <Pressable
            feedback="none"
            style={styles.viewerHit}
            onPress={onClose}
            accessibilityLabel={item?.alt}
            accessibilityHint={t('common.close')}
          >
            {item && <RotatedBannerImage uri={item.imageUrl} aspectRatio={aspectRatio} />}
          </Pressable>
        </ViewerBackdrop>
      </ColorSchemeProvider>
    </Modal>
  );
}

function RotatedBannerImage({ uri, aspectRatio }: { uri: string; aspectRatio: number }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const long = Math.min(
    height - insets.top - insets.bottom - VIEWER_MARGIN * 2,
    (width - VIEWER_MARGIN * 2) * aspectRatio,
  );
  const short = long / aspectRatio;

  return (
    <View
      style={{
        position: 'absolute',
        width: long,
        height: short,
        left: (width - long) / 2,
        top: (height - short) / 2,
        transform: [{ rotate: '90deg' }],
      }}
    >
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" cachePolicy="memory-disk" />
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  slot: {
    width: '100%',
    maxWidth: WIDGET_MAX_WIDTH,
    alignSelf: 'center',
    marginBottom: SdsSpacing.x2,
    borderRadius: SdsRadius.r4,
    overflow: 'hidden',
    backgroundColor: color.bg.neutralWeak,
  },
  viewerHit: {
    flex: 1,
  },
}));

function ViewerBackdrop({ children }: { children: ReactNode }) {
  const styles = useViewerStyles();
  return <View style={styles.viewer}>{children}</View>;
}

const useViewerStyles = createThemedStyles(({ color }) => ({
  viewer: {
    flex: 1,
    backgroundColor: color.bg.layerBasement,
  },
}));
