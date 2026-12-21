import React, { forwardRef, type ReactNode } from 'react';
import {
  PixelRatio,
  Platform,
  StyleSheet,
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from 'react-native';

import { tossfaceLineHeight } from './tossfaceMetrics';

export const TOSSFACE_FONT_FAMILY = 'TossFaceFontMac';

const DEFAULT_FONT_SIZE = 14;

const HEADROOM_EM = 0.2;

function numeric(value: TextStyle['marginTop']): number {
  return typeof value === 'number' ? value : 0;
}

// Tossface glyphs are 128px bitmaps in a 112ppem strike, about 1.14 em tall over a declared ascent of 0.99 em,
// and Android's TextView clips to its bounds, cutting off the top ~0.15 em. iOS draws past a label's bounds.
/** Put it after the caller's style; the compensation adds to a top padding or margin there rather than replacing it. */
export function tossfaceStyle(style?: StyleProp<TextStyle>): TextStyle {
  const flat = StyleSheet.flatten(style) ?? {};
  const lineBox =
    flat.fontSize !== undefined && flat.lineHeight === undefined
      ? { lineHeight: tossfaceLineHeight(flat.fontSize) }
      : null;
  if (Platform.OS !== 'android') return { fontFamily: TOSSFACE_FONT_FAMILY, ...lineBox };
  const room = PixelRatio.roundToNearestPixel(
    Math.ceil((flat.fontSize ?? DEFAULT_FONT_SIZE) * HEADROOM_EM),
  );
  return {
    fontFamily: TOSSFACE_FONT_FAMILY,
    paddingTop: numeric(flat.paddingTop ?? flat.paddingVertical ?? flat.padding) + room,
    marginTop: numeric(flat.marginTop ?? flat.marginVertical ?? flat.margin) - room,
    ...lineBox,
  };
}

export type TossfaceProps = TextProps & {
  children: ReactNode;
  size?: number;
  style?: StyleProp<TextStyle>;
};

export const Tossface = forwardRef<Text, TossfaceProps>(function Tossface(
  { size, style, ...rest },
  ref,
) {
  const sized = size == null ? style : [style, { fontSize: size }];
  return <Text ref={ref} {...rest} style={[sized, tossfaceStyle(sized)]} />;
});
