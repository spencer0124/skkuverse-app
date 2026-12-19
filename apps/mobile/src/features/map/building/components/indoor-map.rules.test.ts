import { describe, expect, it } from 'vitest';
import type { BuildingConnection } from '../building.types';
import { toConnectedBuildings } from './indoor-map.rules';

const connection = (targetSkkuId: number, nameKo: string, displayNo?: string): BuildingConnection => ({
  targetSkkuId,
  targetDisplayNo: displayNo,
  targetName: { ko: nameKo, en: nameKo },
  fromFloor: { ko: '1층', en: '1F' },
  toFloor: { ko: '1층', en: '1F' },
});

describe('toConnectedBuildings', () => {
  it('names a building joined at several floors once, in the order the server first names it', () => {
    // Arrange
    const connections = [connection(3, '법학관', '2'), connection(14, '수선관(별관)', '62'), connection(14, '수선관(별관)', '62')];

    // Act
    const buildings = toConnectedBuildings(connections);

    // Assert
    expect(buildings).toStrictEqual([
      { skkuId: 3, nameKo: '법학관', displayNo: '2' },
      { skkuId: 14, nameKo: '수선관(별관)', displayNo: '62' },
    ]);
  });

  it('keeps a building with no number, with a null one', () => {
    // Act & Assert
    expect(toConnectedBuildings([connection(5, '정문')])).toStrictEqual([{ skkuId: 5, nameKo: '정문', displayNo: null }]);
  });

  it('names nothing for a building with no connections', () => {
    // Act & Assert
    expect(toConnectedBuildings([])).toStrictEqual([]);
  });
});
