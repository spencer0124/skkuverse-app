import { describe, expect, it } from 'vitest';
import dummy from './__fixtures__/building-day.json';
import { buildingDaySchema } from './building-day.schema';

const item = {
  notice: { sourceId: 'skku-main', articleNo: 1, title: '공지', department: null },
  itemId: 'i1',
  title: '일정',
  status: 'scheduled',
  start: { date: '2026-12-01', time: '10:00' },
  places: [{ text: '경영관 33101호', name: '33101호', mapTarget: { skkuId: 12, spaceCd: '33101' } }],
};

const day = (items: unknown[]) => ({
  date: '2026-12-01',
  buildings: [{ building: { skkuId: 12, name: '경영관', code: '33', campus: 'hssc' }, items }],
});

describe('buildingDaySchema against the server dummy', () => {
  it('reads every building and entry, in the server order', () => {
    // Act
    const parsed = buildingDaySchema.parse(dummy.data);

    // Assert
    expect(parsed.date).toBe('2026-12-01');
    expect(parsed.buildings.map((g) => [g.building.skkuId, g.items.length])).toStrictEqual([
      [12, 2],
      [3, 1],
      [13, 1],
      [27, 2],
      [51, 1],
    ]);
  });

  it('keeps every status the dummy carries', () => {
    // Act
    const statuses = buildingDaySchema.parse(dummy.data).buildings.flatMap((g) => g.items.map((i) => i.status));

    // Assert
    expect(new Set(statuses)).toStrictEqual(new Set(['scheduled', 'rescheduled', 'tentative', 'cancelled']));
  });

  it('reads an end alone as a deadline and a date-only span as spanning days', () => {
    // Act
    const [, law, art] = buildingDaySchema.parse(dummy.data).buildings;

    // Assert
    expect(law.items[0].start).toBeUndefined();
    expect(law.items[0].end).toStrictEqual({ date: '2026-12-01', time: '17:00' });
    expect(art.items[0].start).toStrictEqual({ date: '2026-11-28' });
    expect(art.items[0].end).toStrictEqual({ date: '2026-12-04' });
  });

  it('keeps all of an entry’s places and the notice’s department', () => {
    // Act
    const camp = buildingDaySchema.parse(dummy.data).buildings[0].items[0];

    // Assert
    expect(camp.places.map((p) => p.name)).toStrictEqual(['33101호', '33102호']);
    expect(camp.notice.department).toBe('경영대학');
  });

  it('lists one notice under two buildings', () => {
    // Act
    const keys = buildingDaySchema
      .parse(dummy.data)
      .buildings.flatMap((g) => g.items.filter((i) => i.notice.sourceId === 'skku-notice05').map(() => g.building.skkuId));

    // Assert
    expect(keys).toStrictEqual([12, 27]);
  });
});

describe('buildingDaySchema tolerance', () => {
  it('drops only the entry with an unknown status', () => {
    // Arrange
    const raw = day([item, { ...item, itemId: 'i2', status: 'postponed-sine-die' }, { ...item, itemId: 'i3' }]);

    // Act
    const items = buildingDaySchema.parse(raw).buildings[0].items;

    // Assert
    expect(items.map((i) => i.itemId)).toStrictEqual(['i1', 'i3']);
  });

  it('drops an entry with no start and no end', () => {
    // Arrange
    const { start: _start, ...undated } = item;

    // Act
    const items = buildingDaySchema.parse(day([undated, item])).buildings[0].items;

    // Assert
    expect(items).toHaveLength(1);
  });

  it('drops a building left with no readable entry', () => {
    // Arrange
    const raw = day([{ ...item, status: 'unknown' }]);

    // Act
    const parsed = buildingDaySchema.parse(raw);

    // Assert
    expect(parsed.buildings).toStrictEqual([]);
  });

  it('reads an empty day, a null department and a missing code', () => {
    // Arrange
    const raw = {
      date: '2026-12-01',
      buildings: [{ building: { skkuId: 5, name: 'x', campus: 'nsc' }, items: [item] }],
    };

    // Act
    const parsed = buildingDaySchema.parse(raw);

    // Assert
    expect(buildingDaySchema.parse({ date: '2026-12-01', buildings: [] }).buildings).toStrictEqual([]);
    expect(parsed.buildings[0].building.code).toBeNull();
    expect(parsed.buildings[0].items[0].notice.department).toBeNull();
  });

  it('drops a building of an unknown campus alone', () => {
    // Arrange
    const raw = {
      date: '2026-12-01',
      buildings: [
        { building: { skkuId: 5, name: 'x', code: null, campus: 'moon' }, items: [item] },
        day([item]).buildings[0],
      ],
    };

    // Act
    const parsed = buildingDaySchema.parse(raw);

    // Assert
    expect(parsed.buildings.map((g) => g.building.skkuId)).toStrictEqual([12]);
  });
});
