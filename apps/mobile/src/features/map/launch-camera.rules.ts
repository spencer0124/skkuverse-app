import type { Campus, LatLng } from '@skkuverse/shared';
import { distanceMeters } from './campus-proximity.rules';
import type { CampusDef, MapChipCamera } from './map-config.types';
import { NEAR_SERVED_PLACE_M } from './camera.constants';
import { DEFAULT_CAMPUS_RADIUS_M, FALLBACK_CAMPUS } from './map.constants';

export interface LaunchNearby {
  stops: readonly LatLng[];
  stations: readonly LatLng[];
}

export const NO_NEARBY: LaunchNearby = { stops: [], stations: [] };

export function launchNearbyOf({
  stops,
  stations,
  waited,
}: {
  stops: readonly LatLng[] | undefined;
  stations: readonly LatLng[] | undefined;
  waited: boolean;
}): LaunchNearby | null {
  if ((!stops || !stations) && !waited) return null;
  return { stops: stops ?? [], stations: stations ?? [] };
}

export type LaunchCamera =
  | { kind: 'user'; at: LatLng; campus: Campus | null }
  | { kind: 'campus' };

export type LaunchDecision = LaunchCamera | { kind: 'wait' };

interface DecideLaunchInputs {
  fix: LatLng | null;
  campuses: readonly CampusDef[];
  nearby: LaunchNearby | null;
}

export function decideLaunchCamera({ fix, campuses, nearby }: DecideLaunchInputs): LaunchDecision {
  if (!fix) return { kind: 'campus' };
  const inside = campuses.find(
    (c) => distanceMeters(fix.lat, fix.lng, c.centerLat, c.centerLng) <= (c.radiusM ?? DEFAULT_CAMPUS_RADIUS_M),
  );
  if (inside) return { kind: 'user', at: fix, campus: inside.id };
  if (!nearby) return { kind: 'wait' };
  const near = [...nearby.stops, ...nearby.stations].some(
    (p) => distanceMeters(fix.lat, fix.lng, p.lat, p.lng) <= NEAR_SERVED_PLACE_M,
  );
  return near ? { kind: 'user', at: fix, campus: null } : { kind: 'campus' };
}

export function launchCameraOf(
  launch: Extract<LaunchCamera, { kind: 'user' }>,
  campuses: readonly CampusDef[],
  selectedCampus: Campus,
): MapChipCamera {
  const framing = campuses.find((c) => c.id === (launch.campus ?? selectedCampus)) ?? campuses[0];
  return {
    lat: launch.at.lat,
    lng: launch.at.lng,
    zoom: framing?.defaultZoom ?? FALLBACK_CAMPUS.defaultZoom,
    tilt: framing?.defaultTilt ?? 0,
    bearing: framing?.defaultBearing ?? 0,
    durationMs: 0,
  };
}

export function campusToFollowAtLaunch(launch: LaunchCamera, selectedCampus: Campus): Campus | null {
  if (launch.kind !== 'user' || launch.campus === null || launch.campus === selectedCampus) return null;
  return launch.campus;
}

export type LaunchFrameStep =
  | { kind: 'wait' }
  | { kind: 'done' }
  | { kind: 'leave' }
  | { kind: 'frame'; launch: LaunchCamera; campuses: readonly CampusDef[] };

export function launchFrameStep(
  framed: boolean,
  { visibleMapKnown, launch, campuses, cameraTaken }: {
    visibleMapKnown: boolean;
    launch: LaunchCamera | null;
    campuses: readonly CampusDef[] | null;
    cameraTaken: boolean;
  },
): LaunchFrameStep {
  if (framed) return { kind: 'done' };
  if (!visibleMapKnown || !launch || !campuses) return { kind: 'wait' };
  return cameraTaken ? { kind: 'leave' } : { kind: 'frame', launch, campuses };
}
