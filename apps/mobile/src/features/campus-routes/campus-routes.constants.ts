import type { Campus } from '@skkuverse/shared';

export const CAMPUS_ROUTE_IDS = {
  hssc: 'hssc-to-nsc',
  nsc: 'nsc-to-hssc',
} as const satisfies Record<Campus, string>;

export const ROUTES_REFETCH_MS = 30_000;

export const ROUTES_SERVER_MAX_AGE_MS = 15_000;
