import type { Campus } from '@skkuverse/shared';
import type { RideGlyph } from './campus-routes.types';

export const CAMPUS_ROUTE_IDS = {
  hssc: 'hssc-to-nsc',
  nsc: 'nsc-to-hssc',
} as const satisfies Record<Campus, string>;

export const ROUTES_REFETCH_MS = 30_000;

export const ROUTES_SERVER_MAX_AGE_MS = 15_000;

export const RIDE_GLYPHS: Readonly<Record<string, RideGlyph>> = {
  subway: 'train',
  shuttle: 'bus',
  bus: 'bus',
  village: 'bus',
  expressBus: 'bus',
};
