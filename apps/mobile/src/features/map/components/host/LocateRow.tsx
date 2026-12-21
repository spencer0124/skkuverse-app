import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { MAP_CONTROL_GAP, MAP_CONTROL_HEIGHT, MAP_SCREEN_GUTTER } from '../../map-layout.constants';

export function useLocateRowStyle(sheetTop: SharedValue<number>, sheetAnchor: SharedValue<number>) {
  return useAnimatedStyle(() => {
    const top = Math.max(sheetTop.value, sheetAnchor.value);
    return {
      transform: [{ translateY: top - MAP_CONTROL_HEIGHT - MAP_CONTROL_GAP }],
    };
  }, [sheetTop, sheetAnchor]);
}

export function LocateRow({ style, children }: { style: ReturnType<typeof useLocateRowStyle>; children: ReactNode }) {
  return (
    <Animated.View style={[styles.row, style]} pointerEvents="box-none">
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: MAP_SCREEN_GUTTER,
    right: MAP_SCREEN_GUTTER,
    top: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: MAP_CONTROL_GAP,
  },
});
