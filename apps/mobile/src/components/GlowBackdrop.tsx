import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { withAlpha } from '@skkuverse/shared';

export const GLOW_BLUR = 20;

export interface GlowBackdropProps {
  color: string;
  tint: string;
  borderRadius: number;
  breaths: 'forever' | number;
}

const BREATHE = { duration: 1800, easing: Easing.inOut(Easing.sin) };
const FADE_IN = { duration: 600, easing: Easing.out(Easing.quad) };
const SETTLE = { duration: 400, easing: Easing.out(Easing.quad) };

export function GlowBackdrop({ color, tint, borderRadius, breaths }: GlowBackdropProps) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0);
  const started = useRef(false);

  useEffect(() => {
    const toFull = withTiming(1, started.current ? SETTLE : FADE_IN);
    started.current = true;
    if (reduceMotion || breaths === 0) {
      opacity.value = toFull;
      return;
    }
    const legs = breaths === 'forever' ? -1 : breaths * 2;
    opacity.value = withSequence(toFull, withRepeat(withTiming(0.6, BREATHE), legs, true));
  }, [opacity, breaths, reduceMotion]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.glow,
        {
          borderRadius,
          borderColor: withAlpha(color, 0.45),
          backgroundColor: tint,
          // eslint-disable-next-line sds/no-raw-shadow -- a colored glow around the AI card, not elevation: no shadow level is a halo in the card's own color
          boxShadow: `0px 0px ${GLOW_BLUR}px ${withAlpha(color, 0.35)}`,
        },
        animated,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
    borderWidth: 1,
  },
});
