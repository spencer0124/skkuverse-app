/**
 * Opacity 0 on a GlassView or any ancestor stops it rendering, so an opaque layer fades in over full-opacity glass
 * and the frame carrying the card never takes an animated opacity.
 */

import { useState } from 'react';
import { StyleSheet } from 'react-native';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { GlassView } from 'expo-glass-effect';
import { useBottomSheetInternal } from '@gorhom/bottom-sheet';
import { useResolvedScheme } from '../../core/ColorSchemeProvider';
import { createThemedStyles } from '../../core/theme';
import { GLASS_AVAILABLE, glassFloatShadow } from '../glass';
import { fillAt, sheetCardShape, sheetChromeAt, SHEET_FLOAT_INSET } from './chrome';
import { AttachedSheetBackground, sheetBackgroundA11y } from './AttachedSheetBackground';
import { useSheetMotion } from './useSheetMotion';

const AnimatedGlassView = Animated.createAnimatedComponent(GlassView);

function corners({ top, bottom }: { top: number; bottom: number }) {
  'worklet';
  return {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
  };
}

interface ExpandableSheetBackgroundProps {
  style?: StyleProp<ViewStyle>;
  pointerEvents?: ViewProps['pointerEvents'];
  lastIndex: number;
  floatBottomGap?: number;
  announces?: boolean;
  pageAtTop?: boolean;
  fillByIndex?: readonly number[] | null;
}

export function ExpandableSheetBackground({
  style,
  pointerEvents,
  lastIndex,
  floatBottomGap = SHEET_FLOAT_INSET,
  announces = true,
  pageAtTop = false,
  fillByIndex = null,
}: ExpandableSheetBackgroundProps) {
  const styles = useStyles();
  const scheme = useResolvedScheme();
  const { animatedLayoutState } = useBottomSheetInternal();
  const { animatedIndex, animatedPosition } = useSheetMotion();
  const [measured, setMeasured] = useState(false);

  // Gorhom's container height is 0 before the first layout.
  useAnimatedReaction(
    () => animatedLayoutState.get().containerHeight > 0,
    (isMeasured, wasMeasured) => {
      if (isMeasured !== wasMeasured) {
        runOnJS(setMeasured)(isMeasured);
      }
    },
    [],
  );

  // Gorhom's body is as tall as the top detent and moved by a translate, so a `bottom` inset lands off-screen below the top;
  // the card's bottom is a height back from the container. `bottom: 0` plus an explicit `height` is over-constrained, and Yoga's pick between them is unspecified.
  const cardStyle = useAnimatedStyle(() => {
    const shape = sheetCardShape('travelling', animatedIndex.get(), lastIndex, pageAtTop, floatBottomGap);
    const containerHeight = animatedLayoutState.get().containerHeight;
    return {
      height: Math.max(containerHeight - (shape.gap ?? 0) - animatedPosition.get(), 0),
      ...corners(shape),
    };
  }, [lastIndex, floatBottomGap, pageAtTop]);

  const glassStyle = useAnimatedStyle(
    () => corners(sheetCardShape('travelling', animatedIndex.get(), lastIndex, pageAtTop, floatBottomGap)),
    [lastIndex, floatBottomGap, pageAtTop],
  );

  const fillStyle = useAnimatedStyle(() => {
    const index = animatedIndex.get();
    const { fillOpacity } = sheetChromeAt(index, lastIndex, pageAtTop);
    return {
      ...corners(sheetCardShape('travelling', index, lastIndex, pageAtTop, floatBottomGap)),
      opacity: fillByIndex ? fillAt(index, fillByIndex) : fillOpacity,
    };
  }, [lastIndex, floatBottomGap, pageAtTop, fillByIndex]);

  if (!GLASS_AVAILABLE || !measured) {
    return (
      <AttachedSheetBackground
        style={style}
        pointerEvents={pointerEvents}
        announces={announces}
        lastIndex={lastIndex}
        pageAtTop={pageAtTop}
      />
    );
  }

  return (
    <Animated.View
      {...sheetBackgroundA11y(announces)}
      pointerEvents={pointerEvents}
      style={[styles.card, cardStyle]}
    >
      <AnimatedGlassView
        style={[StyleSheet.absoluteFill, glassStyle]}
        glassEffectStyle="regular"
        colorScheme={scheme}
      />
      <Animated.View style={[styles.fill, fillStyle]} />
    </Animated.View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  card: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    // `overflow: 'hidden'` would mask the `boxShadow`.
    overflow: 'visible',
    ...glassFloatShadow,
  },
  fill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: color.bg.layerFloating,
    // UIKit draws the glass with a continuous corner, so the frame matches it.
    borderCurve: 'continuous',
  },
}));
