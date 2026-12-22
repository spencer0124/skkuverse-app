import type { MapChipCamera } from './map-config.types';
import type { MapCameraSnapshot } from './sheet-stack.types';
import type { LatLng } from '@skkuverse/shared';
import { ATTITUDE_TOLERANCE_DEG, POINT_SPAN_DEG, REPEAT_NUDGE_DEG } from './camera.constants';

/** `animateCameraTo` carries no tilt or bearing, and the `camera` prop carries no duration. */
export interface CameraAnimateArg {
  latitude: number;
  longitude: number;
  zoom: number;
  duration: number;
}

export interface CameraCommandArg {
  latitude: number;
  longitude: number;
  zoom: number;
  tilt: number;
  bearing: number;
}

export interface CameraAttitude {
  tilt?: number;
  bearing?: number;
}

export type MapAttitude = CameraAttitude | 'unknown';

export interface MoveCameraHandlers {
  attitude: MapAttitude;
  animate: (arg: CameraAnimateArg) => void;
  command: (arg: CameraCommandArg) => void;
}

function angleBetween(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

export function moveCamera(
  target: MapChipCamera,
  { attitude, animate, command }: MoveCameraHandlers,
): void {
  const { lat, lng, zoom, tilt, bearing, durationMs } = target;

  const attitudeHolds =
    attitude !== 'unknown' &&
    Math.abs((attitude.tilt ?? 0) - tilt) < ATTITUDE_TOLERANCE_DEG &&
    angleBetween(attitude.bearing ?? 0, bearing) < ATTITUDE_TOLERANCE_DEG;

  if (attitudeHolds) {
    animate({ latitude: lat, longitude: lng, zoom, duration: durationMs });
    return;
  }

  command({ latitude: lat, longitude: lng, zoom, tilt, bearing });
}

export interface CameraOrder {
  latitude: number;
  longitude: number;
  zoom?: number;
  tilt?: number;
  bearing?: number;
}

/** The native side applies the `camera` prop only when it differs by value from the last order, not from where the map is, so a repeated order is dropped silently. */
export function distinctCommand<T extends CameraOrder>(prev: CameraOrder | undefined, next: T): T {
  const repeats =
    prev !== undefined &&
    prev.latitude === next.latitude &&
    prev.longitude === next.longitude &&
    prev.zoom === next.zoom &&
    prev.tilt === next.tilt &&
    prev.bearing === next.bearing;
  return repeats ? { ...next, latitude: next.latitude + REPEAT_NUDGE_DEG } : next;
}

export interface ReportedCamera {
  latitude: number;
  longitude: number;
  zoom?: number;
  tilt?: number;
  bearing?: number;
}

export function cameraSnapshotOf(camera: ReportedCamera): MapCameraSnapshot | null {
  if (camera.zoom === undefined) return null;
  return {
    latitude: camera.latitude,
    longitude: camera.longitude,
    zoom: camera.zoom,
    tilt: camera.tilt ?? 0,
    bearing: camera.bearing ?? 0,
  };
}

export type MapFrame = { kind: 'bounds'; sw: LatLng; ne: LatLng } | { kind: 'point'; lat: number; lng: number };

export function frameOf(points: readonly (LatLng | null)[]): MapFrame | null {
  const present = points.filter((p): p is LatLng => p !== null);
  if (present.length === 0) return null;
  const lats = present.map((p) => p.lat);
  const lngs = present.map((p) => p.lng);
  const sw = { lat: Math.min(...lats), lng: Math.min(...lngs) };
  const ne = { lat: Math.max(...lats), lng: Math.max(...lngs) };
  if (ne.lat - sw.lat <= POINT_SPAN_DEG && ne.lng - sw.lng <= POINT_SPAN_DEG) {
    return { kind: 'point', lat: (sw.lat + ne.lat) / 2, lng: (sw.lng + ne.lng) / 2 };
  }
  return { kind: 'bounds', sw, ne };
}

export interface MapPadding {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface FrameMargins {
  top: number;
  bottom: number;
  side: number;
}

export function visibleMapPadding(input: {
  controlsBottom: number;
  sheetRest: number;
  tabBarInset: number;
  margins: FrameMargins;
  containerHeight: number;
  minBand: number;
}): MapPadding {
  const { controlsBottom, sheetRest, tabBarInset, margins, containerHeight, minBand } = input;
  const top = controlsBottom + margins.top;
  const withSheet = Math.max(sheetRest, tabBarInset) + margins.bottom;
  const band = containerHeight - top - withSheet;
  return {
    top,
    bottom: band >= minBand ? withSheet : tabBarInset + margins.bottom,
    left: margins.side,
    right: margins.side,
  };
}
