import { describe, expect, it } from 'vitest';
import { accessibilityKindsOf } from './accessibility.rules';

describe('accessibilityKindsOf', () => {
  it('lists what the building has, the elevator first', () => {
    // Act & Assert
    expect(accessibilityKindsOf({ elevator: true, toilet: true })).toStrictEqual(['elevator', 'toilet']);
    expect(accessibilityKindsOf({ elevator: false, toilet: true })).toStrictEqual(['toilet']);
  });

  it('lists nothing for a building with neither, or with no accessibility data', () => {
    // Act & Assert
    expect(accessibilityKindsOf({ elevator: false, toilet: false })).toStrictEqual([]);
    expect(accessibilityKindsOf(undefined)).toStrictEqual([]);
  });
});
