import type { ComponentType } from 'react';
import { BusIcon, MapTrifoldIcon, MegaphoneSimpleIcon, SquaresFourIcon } from 'phosphor-react-native';
import type { TabRoute } from '@skkuverse/shared';
import { TAB_PHOSPHOR_GLYPHS } from './tab-glyphs.constants';

export interface TabIconProps {
  size?: number;
  color?: string;
  weight?: 'regular' | 'fill';
}

export interface TabGlyph {
  Icon: ComponentType<TabIconProps>;
  scale: number;
}

const PHOSPHOR_ICONS: Readonly<
  Record<(typeof TAB_PHOSPHOR_GLYPHS)[TabRoute]['phosphor'], ComponentType<TabIconProps>>
> = {
  'squares-four': SquaresFourIcon,
  'megaphone-simple': MegaphoneSimpleIcon,
  'map-trifold': MapTrifoldIcon,
  bus: BusIcon,
};

function glyphFor(tab: TabRoute): TabGlyph {
  const { phosphor, scale } = TAB_PHOSPHOR_GLYPHS[tab];
  return { Icon: PHOSPHOR_ICONS[phosphor], scale };
}

export const TAB_GLYPHS: Readonly<Record<TabRoute, TabGlyph>> = {
  home: glyphFor('home'),
  notices: glyphFor('notices'),
  campus: glyphFor('campus'),
  transit: glyphFor('transit'),
};
