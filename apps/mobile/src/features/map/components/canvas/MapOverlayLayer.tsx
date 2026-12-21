import React, { useCallback, useMemo } from 'react';
import { NaverMapMarkerOverlay } from '@mj-studio/react-native-naver-map';
import {
  SdsPalette,
  wrapMarkerLabel,
} from '@skkuverse/shared';
import { useSemanticColors } from '@skkuverse/sds';

import { toCssColor } from './css-color.rules';
import { resolveMarkerGeometry } from './marker-shape.rules';
import { numberCircleLook, type BadgeKey } from './number-circle.rules';
import { MapZoneOverlay } from './MapZoneOverlay';
import { MapRouteOverlay } from './MapRouteOverlay';
import { useLayerOverlays } from '../../useLayerOverlays';
import { useWindowEdgeClock } from './useWindowEdgeClock';
import { resolvePinCollisions } from '../../pins.rules';
import { drawsWhenDimmed } from '../../sheet-lens.rules';
import type { MapLayerDef } from '../../map-config.types';
import type { MapOverlay, MarkerOverlay, MarkerTap } from '../../overlay.types';
import { useAppLanguage } from '../../useAppLanguage';
import { CAPTION_COLS, CAPTION_MAX_LINES, LABEL_Z_INDEX, NO_NATIVE_WRAP, NUMBER_CIRCLE_SIZE, NUMBER_CIRCLE_TEXT_RATIO, SELECTED_Z } from './marker.constants';

const MARKER_ICON = require('../../../../../assets/images/transparent_1x1.png');

/**
 * `setImage` has no equality guard on Android, so an inline image literal would send ~100 markers back
 * through Fresco on every selection change.
 */
const PIN_IMAGE = { symbol: 'black' } as const;
/** Naver's tint blends rather than replaces, so a black disc in a white ring serves every colour. */
const DOT_IMAGE = require('../../../../../assets/images/marker-dot.png');
const CIRCLE_IMAGE = require('../../../../../assets/images/marker-circle.png');

const BADGED_CIRCLE_IMAGES: Record<BadgeKey, number> = {
  '1': require('../../../../../assets/images/marker-circle-badge-1.png'),
  '2': require('../../../../../assets/images/marker-circle-badge-2.png'),
  '3': require('../../../../../assets/images/marker-circle-badge-3.png'),
  '4': require('../../../../../assets/images/marker-circle-badge-4.png'),
  '5': require('../../../../../assets/images/marker-circle-badge-5.png'),
  '6': require('../../../../../assets/images/marker-circle-badge-6.png'),
  '7': require('../../../../../assets/images/marker-circle-badge-7.png'),
  '8': require('../../../../../assets/images/marker-circle-badge-8.png'),
  '9': require('../../../../../assets/images/marker-circle-badge-9.png'),
  '9p': require('../../../../../assets/images/marker-circle-badge-9p.png'),
};
function pickText(text: MapOverlay['text'], lang: string): string {
  if (lang === 'en') return text.en || text.ko;
  if (lang === 'zh') return text.zh || text.ko;
  return text.ko;
}

function placeIdOf(marker: MarkerOverlay): string {
  return marker.tap && marker.tap.kind !== 'chip' ? marker.tap.placeId : marker.id;
}

const PlaceMarker = React.memo(function PlaceMarker({
  lat,
  lng,
  label,
  layerStyle,
  isSelected,
  tap,
  onMarkerTap,
}: {
  lat: number;
  lng: number;
  label: string;
  layerStyle: MapLayerDef['style'];
  isSelected: boolean;
  tap: MarkerTap | null;
  onMarkerTap: (tap: MarkerTap) => void;
}) {
  const onTap = useCallback(() => {
    if (tap) onMarkerTap(tap);
  }, [tap, onMarkerTap]);

  const color = useSemanticColors();
  const geometry = resolveMarkerGeometry(layerStyle?.shape, isSelected, layerStyle);

  return (
    <NaverMapMarkerOverlay
      latitude={lat}
      longitude={lng}
      width={geometry.width}
      height={geometry.height}
      anchor={{ x: 0.5, y: geometry.anchorY }}
      // On Android, `ViewChangesTracker` re-rasterises every custom-view marker every 40 ms
      // (mym0404/react-native-naver-map#120).
      image={geometry.kind === 'pin' ? PIN_IMAGE : DOT_IMAGE}
      tintColor={toCssColor(layerStyle?.color, color.bg.dataBrand)}
      caption={{
        text: wrapMarkerLabel(label, CAPTION_COLS.placeDot, CAPTION_MAX_LINES),
        textSize: layerStyle?.captionTextSize ?? 9,
        requestedWidth: NO_NATIVE_WRAP,
      }}
      isHideCollidedCaptions={tap?.kind !== 'chip'}
      zIndex={isSelected ? SELECTED_Z : 0}
      minZoom={layerStyle?.minZoom}
      maxZoom={layerStyle?.maxZoom}
      onTap={tap ? onTap : undefined}
    />
  );
});

interface MapOverlayLayerProps {
  layer: MapLayerDef;
  buildingCounts?: ReadonlyMap<string, number>;
  collisionPeers: ReadonlySet<string>;
  selectedPlaceId: string | null;
  onMarkerTap: (tap: MarkerTap) => void;
  hiddenIds?: ReadonlySet<string>;
  onlyId?: string;
  dimmed?: boolean;
}

export const MapOverlayLayer = React.memo(function MapOverlayLayer({
  layer,
  collisionPeers,
  selectedPlaceId,
  onMarkerTap,
  hiddenIds,
  onlyId,
  dimmed = false,
  buildingCounts,
}: MapOverlayLayerProps) {
  const { data: overlays } = useLayerOverlays(layer.endpoint, true);
  const lang = useAppLanguage();
  const color = useSemanticColors();

  const all = useMemo(() => {
    const list = overlays ?? [];
    if (onlyId !== undefined) return list.filter((o) => o.id === onlyId);
    return hiddenIds && hiddenIds.size > 0 ? list.filter((o) => !hiddenIds.has(o.id)) : list;
  }, [overlays, hiddenIds, onlyId]);

  const now = useWindowEdgeClock(all);

  const visible = useMemo(() => {
    const own = all.filter((o) => o.layerId === layer.id && (!dimmed || drawsWhenDimmed(o, layer)));
    if (!collisionPeers.has(layer.id)) return own;
    const peers = all.filter(
      (o): o is MarkerOverlay => o.kind === 'marker' && collisionPeers.has(o.layerId),
    );
    const drawn: ReadonlySet<MapOverlay> = new Set(
      resolvePinCollisions(peers, now, selectedPlaceId),
    );
    return own.filter((o) => o.kind !== 'marker' || drawn.has(o));
  }, [all, layer, dimmed, collisionPeers, now, selectedPlaceId]);

  if (!visible.length) return null;

  return (
    <>
      {visible.map((overlay) => {
        const key = `${layer.id}-${overlay.id}`;

        if (overlay.kind === 'polygon') {
          return (
            <MapZoneOverlay
              key={key}
              overlay={overlay}
              layerStyle={layer.style}
              onOverlayTap={onMarkerTap}
            />
          );
        }
        if (overlay.kind === 'path') {
          return (
            <MapRouteOverlay
              key={key}
              overlay={overlay}
              layerStyle={layer.style}
              onOverlayTap={onMarkerTap}
            />
          );
        }

        const marker: MarkerOverlay = overlay;
        const label = pickText(marker.text, lang);
        const onTap = marker.tap ? () => onMarkerTap(marker.tap!) : undefined;

        if (layer.markerStyle === 'textLabel') {
          return (
            <NaverMapMarkerOverlay
              key={key}
              latitude={marker.lat}
              longitude={marker.lng}
              width={1}
              height={1}
              image={MARKER_ICON}
              caption={{
                text: wrapMarkerLabel(
                  label,
                  CAPTION_COLS.textLabel,
                  CAPTION_MAX_LINES,
                ),
                textSize: layer.style?.captionTextSize ?? 7,
                color: dimmed ? color.fg.disabled : toCssColor(layer.style?.color, 'black'),
                requestedWidth: NO_NATIVE_WRAP,
              }}
              isHideCollidedCaptions
              globalZIndex={layer.style?.zIndex ?? LABEL_Z_INDEX}
              minZoom={layer.style?.minZoom}
              maxZoom={layer.style?.maxZoom}
              onTap={onTap}
            />
          );
        }

        if (layer.markerStyle === 'placeDot') {
          return (
            <PlaceMarker
              key={key}
              lat={marker.lat}
              lng={marker.lng}
              label={label}
              layerStyle={layer.style}
              isSelected={selectedPlaceId !== null && placeIdOf(marker) === selectedPlaceId}
              tap={marker.tap}
              onMarkerTap={onMarkerTap}
            />
          );
        }

        const dotSize = layer.style?.size ?? NUMBER_CIRCLE_SIZE;
        const look = numberCircleLook(dotSize, buildingCounts?.get(marker.id));
        return (
          <NaverMapMarkerOverlay
            key={key}
            latitude={marker.lat}
            longitude={marker.lng}
            width={look.width}
            height={look.height}
            anchor={look.anchor}
            // `ViewChangesTracker` redraws a child-View marker every 40 ms until it unmounts, and the library has no
            // `tracksViewChanges` to stop it.
            image={look.badge === null ? CIRCLE_IMAGE : BADGED_CIRCLE_IMAGES[look.badge]}
            tintColor={look.badge === null ? color.bg.dataBrand : undefined}
            caption={{
              text: label,
              align: 'Center',
              color: SdsPalette.static.white,
              textSize: Math.round(dotSize * NUMBER_CIRCLE_TEXT_RATIO),
              requestedWidth: NO_NATIVE_WRAP,
            }}
            isHideCollidedCaptions={false}
            minZoom={layer.style?.minZoom}
            maxZoom={layer.style?.maxZoom}
            onTap={onTap}
          />
        );
      })}
    </>
  );
});
