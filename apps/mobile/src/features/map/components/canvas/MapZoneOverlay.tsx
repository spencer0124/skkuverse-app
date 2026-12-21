import { useCallback, useMemo } from 'react';
import { useSemanticColors } from '@skkuverse/sds';
import { NaverMapPolygonOverlay } from '@mj-studio/react-native-naver-map';

import { toCssColor } from './css-color.rules';
import { toPolygonGeometry, zoneFillColor } from './overlay-geometry.rules';
import type { MapLayerDef } from '../../map-config.types';
import type { MapOverlay, MarkerTap } from '../../overlay.types';

interface MapZoneOverlayProps {
  overlay: Extract<MapOverlay, { kind: 'polygon' }>;
  layerStyle: MapLayerDef['style'];
  onOverlayTap: (tap: MarkerTap) => void;
}

export function MapZoneOverlay({ overlay, layerStyle, onOverlayTap }: MapZoneOverlayProps) {
  const color = useSemanticColors();
  const geometry = useMemo(() => toPolygonGeometry(overlay.rings), [overlay.rings]);

  const tap = overlay.tap;
  const onTap = useCallback(() => {
    if (tap) onOverlayTap(tap);
  }, [tap, onOverlayTap]);

  if (!geometry) return null;

  const fill = zoneFillColor(toCssColor(layerStyle?.color, color.bg.dataBrand), layerStyle?.fillOpacity);

  return (
    <NaverMapPolygonOverlay
      coords={geometry.coords}
      holes={geometry.holes}
      color={fill}
      outlineColor={toCssColor(layerStyle?.outlineColor, toCssColor(layerStyle?.color, color.bg.dataBrand))}
      outlineWidth={layerStyle?.outlineWidth}
      minZoom={layerStyle?.minZoom}
      maxZoom={layerStyle?.maxZoom}
      onTap={tap ? onTap : undefined}
    />
  );
}
