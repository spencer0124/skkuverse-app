import { describe, expect, it } from 'vitest';
import { cropRegionAround, intersects } from './map-crop.rules';

const BOUNDS = { width: 4000, height: 3000 };

describe('cropRegionAround', () => {
  it('centers a region of the asked width on the building', () => {
    // Act
    const region = cropRegionAround({ cx: 2000, cy: 1500 }, BOUNDS, 16 / 9, 1600);

    // Assert
    expect(region).toStrictEqual({ x: 1200, y: 1050, width: 1600, height: 900 });
  });

  it('moves the region inward rather than cutting it at an edge', () => {
    // Act
    const corner = cropRegionAround({ cx: 100, cy: 80 }, BOUNDS, 16 / 9, 1600);
    const far = cropRegionAround({ cx: 3990, cy: 2990 }, BOUNDS, 16 / 9, 1600);

    // Assert
    expect([corner.x, corner.y]).toStrictEqual([0, 0]);
    expect([far.x + far.width, far.y + far.height]).toStrictEqual([4000, 3000]);
  });

  it('keeps the aspect when the width asked is wider than the map allows', () => {
    // Act
    const region = cropRegionAround({ cx: 2000, cy: 1500 }, BOUNDS, 16 / 9, 9000);

    // Assert
    expect(region.width / region.height).toBeCloseTo(16 / 9);
    expect(region.height).toBeLessThanOrEqual(BOUNDS.height);
    expect(region.width).toBeLessThanOrEqual(BOUNDS.width);
  });
});

describe('intersects', () => {
  const region = { x: 100, y: 100, width: 200, height: 100 };

  it('is true for a rect that overlaps the region, even by a corner', () => {
    // Act & Assert
    expect(intersects({ x: 250, y: 150, width: 500, height: 500 }, region)).toBe(true);
    expect(intersects({ x: 0, y: 0, width: 5000, height: 5000 }, region)).toBe(true);
  });

  it('is false for a rect that only touches the region, or lies away from it', () => {
    // Act & Assert
    expect(intersects({ x: 300, y: 100, width: 50, height: 50 }, region)).toBe(false);
    expect(intersects({ x: 0, y: 0, width: 50, height: 50 }, region)).toBe(false);
  });
});
