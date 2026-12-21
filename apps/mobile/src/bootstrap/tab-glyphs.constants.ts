import type { TabRoute } from '@skkuverse/shared';

export const TAB_PHOSPHOR_GLYPHS = {
  home: { phosphor: 'squares-four', scale: 1 },
  notices: { phosphor: 'megaphone-simple', scale: 1 },
  campus: { phosphor: 'map-trifold', scale: 1 },
  transit: { phosphor: 'bus', scale: 0.86 },
} as const satisfies Readonly<Record<TabRoute, { phosphor: string; scale: number }>>;
