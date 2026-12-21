import { useCallback, useRef, useState } from 'react';
import {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { BAR_H, CENTER_DROP, COMPACT_H, COMPACT_W, DROP, GAP, PULL, SIDE_PAD } from './bottom-bar.constants';

const COLLAPSE_TIMING = { duration: 240, easing: Easing.out(Easing.cubic) } as const;

export function useCollapsingBar(screenW: number, isBottomBar: boolean) {
  const collapseProgress = useSharedValue(0);
  const lastY = useRef(0);
  const [leftW, setLeftW] = useState(44);
  const [rightW, setRightW] = useState(44);
  const centerInset = (w: number) => SIDE_PAD + w + GAP;
  const expandedW = Math.max(120, screenW - centerInset(leftW) - centerInset(rightW));

  const leftStyle = useAnimatedStyle(() => {
    const c = collapseProgress.value;
    return {
      opacity: interpolate(c, [0, 1], [1, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: interpolate(c, [0, 1], [0, PULL], Extrapolation.CLAMP) },
        { translateY: interpolate(c, [0, 1], [0, DROP], Extrapolation.CLAMP) },
        { scale: interpolate(c, [0, 1], [1, 0.7], Extrapolation.CLAMP) },
      ],
      pointerEvents: c > 0.5 ? 'none' : 'auto',
    };
  });
  const rightStyle = useAnimatedStyle(() => {
    const c = collapseProgress.value;
    return {
      opacity: interpolate(c, [0, 1], [1, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: interpolate(c, [0, 1], [0, -PULL], Extrapolation.CLAMP) },
        { translateY: interpolate(c, [0, 1], [0, DROP], Extrapolation.CLAMP) },
        { scale: interpolate(c, [0, 1], [1, 0.7], Extrapolation.CLAMP) },
      ],
      pointerEvents: c > 0.5 ? 'none' : 'auto',
    };
  });
  const centerStyle = useAnimatedStyle(() => {
    const c = collapseProgress.value;
    return {
      width: interpolate(c, [0, 1], [expandedW, COMPACT_W], Extrapolation.CLAMP),
      height: interpolate(c, [0, 1], [BAR_H, COMPACT_H], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(c, [0, 1], [0, CENTER_DROP], Extrapolation.CLAMP) }],
    };
  });

  const expand = useCallback(() => {
    collapseProgress.set(withTiming(0, COLLAPSE_TIMING));
    lastY.current = 0;
  }, [collapseProgress]);

  const onScroll = useCallback(
    (y: number) => {
      if (!isBottomBar) return;
      if (y < 10) {
        collapseProgress.set(withTiming(0, COLLAPSE_TIMING));
        lastY.current = y;
        return;
      }
      const dy = y - lastY.current;
      if (y < 0 || Math.abs(dy) < 6) return;
      if (dy > 0) {
        collapseProgress.set(withTiming(1, COLLAPSE_TIMING));
      } else {
        collapseProgress.set(withTiming(0, COLLAPSE_TIMING));
      }
      lastY.current = y;
    },
    [collapseProgress, isBottomBar],
  );

  return { leftW, setLeftW, rightW, setRightW, centerInset, leftStyle, rightStyle, centerStyle, expand, onScroll };
}

export type CollapsingBar = ReturnType<typeof useCollapsingBar>;
