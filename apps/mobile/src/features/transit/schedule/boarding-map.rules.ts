export interface LatLng {
  lat: number;
  lng: number;
}

export interface CardCamera {
  latitude: number;
  longitude: number;
  zoom: number;
}

export interface CardMap {
  markers: readonly { id: string; label: string; number: number; coords: LatLng }[];
  paths: readonly { from: string; to: string; points: readonly LatLng[] }[];
}

export interface CardPoint {
  x: number;
  y: number;
}

export interface CardWalk {
  shaft: CardPoint[];
  head: readonly [CardPoint, CardPoint, CardPoint];
}

export interface CardLayout {
  pin: CardPoint;
  exits: { id: string; number: number; at: CardPoint }[];
  walks: CardWalk[];
}

export const STOP_END = 'stop';

export const EXIT_DIAMETER_PT = 20;

/** WHY: the arrowhead stops short of the pin or exit circle at a walk's end; a walk whose end marker was dropped is drawn whole. */
export const ARROW_GAP_PT = { stop: 6, marker: EXIT_DIAMETER_PT / 2 + 3 } as const;

export const ARROW_HEAD_PT = { length: 10, halfWidth: 5 } as const;

const WORLD_PT = 512;

/**
 * EVIDENCE: 512·2^18 pt span the world, so a 335 pt card at Seoul's latitude shows about 80 m across,
 * and an exit 10 m from its stop sits 42 pt from it: two marks, not one.
 */
export const MAX_CARD_ZOOM = 18;

function toWorld({ lat, lng }: LatLng): { x: number; y: number } {
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: (lng + 180) / 360,
    y: 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI),
  };
}

function fromWorld(x: number, y: number): LatLng {
  const lng = x * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
  return { lat, lng };
}

export function fitCamera(
  points: readonly LatLng[],
  width: number,
  height: number,
  padding: number,
): CardCamera {
  const world = points.map(toWorld);
  const xs = world.map((p) => p.x);
  const ys = world.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const spanX = (maxX - minX) * WORLD_PT;
  const spanY = (maxY - minY) * WORLD_PT;
  const fitX = spanX > 0 ? Math.log2(Math.max(width - 2 * padding, 1) / spanX) : Infinity;
  const fitY = spanY > 0 ? Math.log2(Math.max(height - 2 * padding, 1) / spanY) : Infinity;
  const zoom = Math.min(fitX, fitY, MAX_CARD_ZOOM);

  const center = fromWorld((minX + maxX) / 2, (minY + maxY) / 2);
  return { latitude: center.lat, longitude: center.lng, zoom };
}

export function toCardPoint(point: LatLng, camera: CardCamera, width: number, height: number): CardPoint {
  const scale = WORLD_PT * 2 ** camera.zoom;
  const centre = toWorld({ lat: camera.latitude, lng: camera.longitude });
  const world = toWorld(point);
  return {
    x: width / 2 + (world.x - centre.x) * scale,
    y: height / 2 + (world.y - centre.y) * scale,
  };
}

function distance(a: CardPoint, b: CardPoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** WHY: never cuts more than half the path, so a very short walk's arrow still points somewhere. */
export function trimEnd(path: readonly CardPoint[], pt: number): CardPoint[] {
  if (path.length < 2 || pt <= 0) return [...path];
  let total = 0;
  for (let i = 1; i < path.length; i++) total += distance(path[i - 1], path[i]);
  let remaining = Math.min(pt, total / 2);

  const out = [...path];
  while (out.length >= 2 && remaining > 0) {
    const end = out[out.length - 1];
    const prev = out[out.length - 2];
    const seg = distance(prev, end);
    if (seg > remaining) {
      const t = (seg - remaining) / seg;
      out[out.length - 1] = {
        x: prev.x + (end.x - prev.x) * t,
        y: prev.y + (end.y - prev.y) * t,
      };
      remaining = 0;
    } else {
      out.pop();
      remaining -= seg;
    }
  }
  return out.length >= 2 ? out : [...path];
}

export function cardPoints(stop: LatLng, map: CardMap): LatLng[] {
  return [stop, ...map.markers.map((m) => m.coords), ...map.paths.flatMap((p) => p.points)];
}

export function arrowGapPt(to: string, map: CardMap): number {
  if (to === STOP_END) return ARROW_GAP_PT.stop;
  return map.markers.some((m) => m.id === to) ? ARROW_GAP_PT.marker : 0;
}

/** WHY: a zero vector for a path with no length, so its head has no area rather than a NaN corner. */
function headingAtEnd(path: readonly CardPoint[]): CardPoint {
  const end = path[path.length - 1];
  for (let i = path.length - 2; i >= 0; i--) {
    const length = distance(path[i], end);
    if (length > 0) return { x: (end.x - path[i].x) / length, y: (end.y - path[i].y) / length };
  }
  return { x: 0, y: 0 };
}

function layoutWalk(points: readonly CardPoint[], gapPt: number): CardWalk {
  const tip = trimEnd(points, gapPt);
  const apex = tip[tip.length - 1];
  const heading = headingAtEnd(tip);
  const base = {
    x: apex.x - heading.x * ARROW_HEAD_PT.length,
    y: apex.y - heading.y * ARROW_HEAD_PT.length,
  };
  const wing = { x: -heading.y * ARROW_HEAD_PT.halfWidth, y: heading.x * ARROW_HEAD_PT.halfWidth };
  return {
    shaft: trimEnd(tip, ARROW_HEAD_PT.length),
    head: [apex, { x: base.x + wing.x, y: base.y + wing.y }, { x: base.x - wing.x, y: base.y - wing.y }],
  };
}

export function layoutCard(
  stop: LatLng,
  map: CardMap,
  camera: CardCamera,
  width: number,
  height: number,
): CardLayout {
  const place = (point: LatLng) => toCardPoint(point, camera, width, height);
  return {
    pin: place(stop),
    exits: map.markers.map((m) => ({ id: m.id, number: m.number, at: place(m.coords) })),
    walks: map.paths.map((path) => layoutWalk(path.points.map(place), arrowGapPt(path.to, map))),
  };
}

export function describeMap(stopName: string, map: CardMap): string {
  const labelOf = (id: string) =>
    id === STOP_END ? stopName : map.markers.find((m) => m.id === id)?.label;
  const walks = map.paths.flatMap((p) => {
    const from = labelOf(p.from);
    const to = labelOf(p.to);
    return from && to ? [`${from} → ${to}`] : [];
  });
  return walks.length > 0 ? walks.join(', ') : [stopName, ...map.markers.map((m) => m.label)].join(', ');
}
