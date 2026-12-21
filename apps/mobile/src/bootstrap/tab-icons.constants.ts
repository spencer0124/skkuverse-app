import type { ComponentType } from 'react';
import { BusIcon, MapTrifoldIcon, MegaphoneSimpleIcon, SquaresFourIcon } from 'phosphor-react-native';
import type { TabRoute } from '@skkuverse/shared';

export interface TabIconProps {
  size?: number;
  color?: string;
  weight?: 'regular' | 'fill';
}

export interface TabGlyph {
  Icon: ComponentType<TabIconProps>;
  scale: number;
}

const BUS_INK_SCALE = 0.86;

export const TAB_GLYPHS: Readonly<Record<TabRoute, TabGlyph>> = {
  home: { Icon: SquaresFourIcon, scale: 1 },
  notices: { Icon: MegaphoneSimpleIcon, scale: 1 },
  campus: { Icon: MapTrifoldIcon, scale: 1 },
  transit: { Icon: BusIcon, scale: BUS_INK_SCALE },
};
