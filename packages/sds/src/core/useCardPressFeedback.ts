/**
 * WHY: the inset card's own motion, apart from `usePressFeedback`: it shrinks by a ratio with its content, and its fill and scale run on
 * separate timings, where every other pressable shrinks by a distance on one shared progress (ADR 0014).
 */
import { useCallback, useContext, useEffect } from 'react';
import type { GestureResponderEvent, PressableProps, ViewStyle } from 'react-native';
import {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type WithTimingConfig,
} from 'react-native-reanimated';
import { SdsCurves } from '@skkuverse/shared';
import {
  CARD_PRESS_FILL_DURATION,
  CARD_PRESS_SCALE,
  CARD_PRESS_SCALE_DURATION,
  resolvePressFeedback,
  scopeScales,
} from './pressFeedback';
import { PressableScopeContext } from './usePressFeedback';
import { useReduceMotion } from './useReduceMotion';

const [x1, y1, x2, y2] = SdsCurves.standard;
const easing = Easing.bezier(x1, y1, x2, y2);
const FILL_TIMING: WithTimingConfig = { duration: CARD_PRESS_FILL_DURATION, easing, reduceMotion: ReduceMotion.Never };
const SCALE_TIMING: WithTimingConfig = { duration: CARD_PRESS_SCALE_DURATION, easing, reduceMotion: ReduceMotion.Never };

export interface UseCardPressFeedbackOptions {
  disabled?: boolean;
  onPressIn?: PressableProps['onPressIn'];
  onPressOut?: PressableProps['onPressOut'];
}

export interface CardPressFeedback {
  triggerProps: {
    onPressIn: (event: GestureResponderEvent) => void;
    onPressOut: (event: GestureResponderEvent) => void;
  };
  fillAnimatedStyle: ReturnType<typeof useAnimatedStyle<Pick<ViewStyle, 'opacity'>>>;
  cardAnimatedStyle: ReturnType<typeof useAnimatedStyle<Pick<ViewStyle, 'transform'>>>;
  scope: boolean;
}

export function useCardPressFeedback({
  disabled = false,
  onPressIn,
  onPressOut,
}: UseCardPressFeedbackOptions = {}): CardPressFeedback {
  const reducedMotion = useReduceMotion();
  const insideScalingPressable = useContext(PressableScopeContext);
  const context = { feedback: 'both', hasSurface: true, reducedMotion, insideScalingPressable } as const;
  const policy = resolvePressFeedback({ ...context, disabled, loading: false });
  const scope = scopeScales(context);

  const fill = useSharedValue(0);
  const shrink = useSharedValue(0);

  useEffect(() => {
    if (!disabled) return;
    cancelAnimation(fill);
    cancelAnimation(shrink);
    fill.set(0);
    shrink.set(0);
  }, [disabled, fill, shrink]);

  const handlePressIn = useCallback(
    (event: GestureResponderEvent) => {
      onPressIn?.(event);
      if (disabled) return;
      fill.set(withTiming(1, FILL_TIMING));
      shrink.set(withTiming(1, SCALE_TIMING));
    },
    [onPressIn, disabled, fill, shrink],
  );

  const handlePressOut = useCallback(
    (event: GestureResponderEvent) => {
      onPressOut?.(event);
      fill.set(withTiming(0, FILL_TIMING));
      shrink.set(withTiming(0, SCALE_TIMING));
    },
    [onPressOut, fill, shrink],
  );

  const fillOn = policy.color;
  const scaleOn = policy.scale;

  const fillAnimatedStyle = useAnimatedStyle(() => ({ opacity: fillOn ? fill.get() : 0 }));
  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleOn ? 1 + (CARD_PRESS_SCALE - 1) * shrink.get() : 1 }],
  }));

  return {
    triggerProps: { onPressIn: handlePressIn, onPressOut: handlePressOut },
    fillAnimatedStyle,
    cardAnimatedStyle,
    scope,
  };
}
