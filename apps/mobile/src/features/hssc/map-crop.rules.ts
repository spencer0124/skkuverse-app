export interface CropRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** WHY: a region around a center, `width` units wide at `aspect` (width over height), moved inward rather than cut when the center sits at an edge. */
export function cropRegionAround(
  center: { cx: number; cy: number },
  bounds: { width: number; height: number },
  aspect: number,
  width: number,
): CropRegion {
  const w = Math.min(width, bounds.width, bounds.height * aspect);
  const h = w / aspect;
  const x = Math.min(Math.max(center.cx - w / 2, 0), bounds.width - w);
  const y = Math.min(Math.max(center.cy - h / 2, 0), bounds.height - h);
  return { x, y, width: w, height: h };
}

export function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
