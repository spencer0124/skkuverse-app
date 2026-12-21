/**
 * The SDK wants the opposite of RFC 7946 winding, which the server guarantees, so every ring is reversed, never
 * measured: a wrongly wound ring still draws and silently refuses taps.
 */

import type { Coord } from '@mj-studio/react-native-naver-map';
import type { LatLng } from '@skkuverse/shared';

export function toNaverCoords(points: readonly LatLng[]): Coord[] {
  return points.map(({ lat, lng }) => ({ latitude: lat, longitude: lng }));
}

export function toPolygonGeometry(
  rings: readonly LatLng[][],
): { coords: Coord[]; holes: Coord[][] } | null {
  const [outer, ...holes] = rings;
  if (!outer) return null;
  return {
    coords: toNaverCoords(outer).reverse(),
    holes: holes.map((ring) => toNaverCoords(ring).reverse()),
  };
}

const RGB_HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const ZONE_FILL_OPACITY = 0.12;

export function zoneFillColor(css: string, opacity: number | undefined): string {
  return withAlpha(css, opacity ?? ZONE_FILL_OPACITY);
}

export function withAlpha(css: string, opacity: number | undefined): string {
  if (opacity === undefined || !Number.isFinite(opacity)) return css;
  const match = RGB_HEX_RE.exec(css);
  if (!match) return css;

  const digits = match[1]!;
  const rgb =
    digits.length === 3
      ? digits
          .split('')
          .map((d) => d + d)
          .join('')
      : digits;

  const alpha = Math.round(Math.min(1, Math.max(0, opacity)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `#${rgb}${alpha}`;
}
