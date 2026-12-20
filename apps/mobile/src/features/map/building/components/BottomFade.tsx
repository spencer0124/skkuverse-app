import type { ReactNode } from 'react';
import MaskedView from '@react-native-masked-view/masked-view';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SdsSpacing } from '@skkuverse/shared';
import { useSemanticColors } from '@skkuverse/sds';

const FADE_HEIGHT = SdsSpacing.x8;
const FADE_STOPS = [
  { offset: 0, opacity: 1 },
  { offset: 0.4, opacity: 0.78 },
  { offset: 0.75, opacity: 0.32 },
  { offset: 1, opacity: 0 },
];

interface BottomFadeProps {
  width: number;
  height: number;
  children: ReactNode;
}

/** WHY: a mask thins the content's own alpha, so the strip ends in whatever surface lies behind it, light, dark or glass, with no edge color; only the mask's alpha counts, never its fill color. */
export function BottomFade({ width, height, children }: BottomFadeProps) {
  const color = useSemanticColors();

  return (
    <MaskedView
      style={{ width, height }}
      maskElement={
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="bottom-fade" x1="0" y1="0" x2="0" y2="1">
              {FADE_STOPS.map((stop) => (
                <Stop key={stop.offset} offset={stop.offset} stopColor={color.fg.neutral} stopOpacity={stop.opacity} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={width} height={height - FADE_HEIGHT} fill={color.fg.neutral} />
          <Rect x="0" y={height - FADE_HEIGHT} width={width} height={FADE_HEIGHT} fill="url(#bottom-fade)" />
        </Svg>
      }
    >
      {children}
    </MaskedView>
  );
}
