import type { MarkerShape } from '../../map-config.types';
import type { MarkerTap } from '../../overlay.types';
import { DOT_CANVAS_RATIO, DOT_DIAMETER, PIN_HEIGHT, PIN_WIDTH } from './marker.constants';

const DEFAULT_SHAPE: MarkerShape = 'dotThenPin';
export interface MarkerGeometry {
  kind: 'pin' | 'dot';
  canvasWidth: number;
  canvasHeight: number;
  anchorY: number;
}

type StyleGeometry = {
  width?: number;
  height?: number;
  size?: number;
};

function kindOf(shape: MarkerShape | undefined, isSelected: boolean): 'pin' | 'dot' {
  switch (shape ?? DEFAULT_SHAPE) {
    case 'pin':
      return 'pin';
    case 'dot':
      return 'dot';
    case 'dotThenPin':
      return isSelected ? 'pin' : 'dot';
  }
}

export function resolveMarkerGeometry(
  shape: MarkerShape | undefined,
  isSelected: boolean,
  style: StyleGeometry | undefined,
): MarkerGeometry {
  const pinWidth = style?.width ?? PIN_WIDTH;
  const kind = kindOf(shape, isSelected);

  if (kind === 'pin') {
    return {
      kind,
      canvasWidth: pinWidth,
      canvasHeight: style?.height ?? PIN_HEIGHT,
      anchorY: 1,
    };
  }

  const visibleDiameter = isSelected ? pinWidth : (style?.size ?? DOT_DIAMETER);
  const canvas = visibleDiameter * DOT_CANVAS_RATIO;
  return { kind, canvasWidth: canvas, canvasHeight: canvas, anchorY: 0.5 };
}

export function namesArea(tap: MarkerTap | null): boolean {
  return tap?.kind === 'chip';
}
