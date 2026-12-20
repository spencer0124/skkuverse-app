import { describe, expect, it } from 'vitest';
import { buildingTitleOf } from './building-title.rules';

describe('buildingTitleOf', () => {
  const building = { campusLabel: '인사캠', name: { ko: '수선관', en: 'Susun Hall' } };

  it('puts the campus before the name, in the app language', () => {
    // Act & Assert
    expect(buildingTitleOf(building, 'ko')).toBe('인사캠 수선관');
    expect(buildingTitleOf(building, 'en')).toBe('인사캠 Susun Hall');
  });
});
