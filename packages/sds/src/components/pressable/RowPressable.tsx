/**
 * WHY: the veil is a layer of its own rather than the row's background, so a surface the caller gives the row in `style` stays under it;
 * `Pressable`'s `bg` would replace that surface.
 */
import React, { forwardRef, type ReactNode } from 'react';
import {
  Pressable as RNPressable,
  StyleSheet,
  type PressableProps as RNPressableProps,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { SdsRadius } from '@skkuverse/shared';
import { CARD_PRESS_FILL } from '../../core/pressFeedback';
import { createThemedStyles } from '../../core/theme';
import { useCardPressFeedback } from '../../core/useCardPressFeedback';
import { PressableScopeContext, usePressFeedback } from '../../core/usePressFeedback';

export interface RowPressableProps extends Omit<RNPressableProps, 'style' | 'children' | 'disabled'> {
  disabled?: boolean;
  /** WHY: a row set in from the screen's edges (a list with thumbnails) presses as a card in its padding box, where a veil would run edge to edge. */
  card?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

export const RowPressable = forwardRef<View, RowPressableProps>(function RowPressable({ card = false, ...props }, ref) {
  return card ? <CardRowPressable ref={ref} {...props} /> : <VeilRowPressable ref={ref} {...props} />;
});

type RowProps = Omit<RowPressableProps, 'card'>;

const VeilRowPressable = forwardRef<View, RowProps>(function VeilRowPressable(
  {
    style,
    contentStyle,
    children,
    disabled = false,
    onPress,
    onPressIn,
    onPressOut,
    onLayout,
    accessibilityRole = 'button',
    accessibilityState,
    ...rest
  },
  ref,
) {
  const press = usePressFeedback({
    bg: 'transparent',
    disabled,
    onPressIn,
    onPressOut,
    onLayout,
  });

  return (
    <RNPressable
      ref={ref}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled, ...accessibilityState }}
      onPress={disabled ? undefined : onPress}
      {...rest}
      {...press.triggerProps}
      style={[styles.root, style]}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, press.surfaceAnimatedStyle]} />
      <Animated.View style={[contentStyle, press.targetAnimatedStyle]}>
        <PressableScopeContext.Provider value={press.scope}>{children}</PressableScopeContext.Provider>
      </Animated.View>
    </RNPressable>
  );
});

const CardRowPressable = forwardRef<View, RowProps>(function CardRowPressable(
  {
    style,
    contentStyle,
    children,
    disabled = false,
    onPress,
    onPressIn,
    onPressOut,
    accessibilityRole = 'button',
    accessibilityState,
    ...rest
  },
  ref,
) {
  const cardStyles = useCardStyles();
  const press = useCardPressFeedback({ disabled, onPressIn, onPressOut });

  return (
    <RNPressable
      ref={ref}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled, ...accessibilityState }}
      onPress={disabled ? undefined : onPress}
      {...rest}
      {...press.triggerProps}
      style={[styles.root, style]}
    >
      <Animated.View style={press.cardAnimatedStyle}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, cardStyles.fill, press.fillAnimatedStyle]} />
        <View style={contentStyle}>
          <PressableScopeContext.Provider value={press.scope}>{children}</PressableScopeContext.Provider>
        </View>
      </Animated.View>
    </RNPressable>
  );
});

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
});

const useCardStyles = createThemedStyles(({ color }) => ({
  fill: { borderRadius: SdsRadius.r3, backgroundColor: color.bg[CARD_PRESS_FILL] },
}));
