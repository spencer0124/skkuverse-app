import { describe, expect, it } from 'vitest';
import dummy from './__fixtures__/building-week.dummy.json';
import live from './__fixtures__/building-week.json';
import { buildingWeekSchema } from './building-week.schema';

const item = {
  notice: { sourceId: 'skku-main', articleNo: 1, title: '공지', department: null },
  itemId: 'i1',
  title: '일정',
  status: 'scheduled',
  places: [{ text: '경영관 33101호', name: '33101호', mapTarget: { skkuId: 12, spaceCd: '33101' } }],
  occurrences: [{ start: { date: '2026-12-01', time: '10:00' } }],
};

const week = (items: unknown[]) => ({
  from: '2026-12-01',
  to: '2026-12-07',
  buildings: [{ building: { skkuId: 12, name: '경영관', code: '33', campus: 'hssc' }, items }],
});

describe('buildingWeekSchema against the server dummy', () => {
  it('reads the window, every building and every item, in the server order', () => {
    // Act
    const parsed = buildingWeekSchema.parse(dummy.data);

    // Assert
    expect([parsed.from, parsed.to]).toStrictEqual(['2026-12-01', '2026-12-07']);
    expect(parsed.buildings.map((g) => [g.building.skkuId, g.items.length])).toStrictEqual([
      [27, 3],
      [12, 2],
      [3, 2],
      [11, 1],
      [51, 1],
      [13, 1],
      [31, 1],
    ]);
  });

  it('keeps every status the dummy carries', () => {
    // Act
    const statuses = buildingWeekSchema.parse(dummy.data).buildings.flatMap((g) => g.items.map((i) => i.status));

    // Assert
    expect(new Set(statuses)).toStrictEqual(new Set(['scheduled', 'rescheduled', 'tentative', 'cancelled']));
  });

  it('keeps a repeat as two occurrences and a two-day event as two', () => {
    // Act
    const items = buildingWeekSchema.parse(dummy.data).buildings.flatMap((g) => g.items);
    const tutoring = items.find((i) => i.itemId === 'i1' && i.title === '기말 대비 튜터링');
    const blood = items.find((i) => i.title === '헌혈 캠페인');

    // Assert
    expect(tutoring?.occurrences.map((o) => o.start?.date)).toStrictEqual(['2026-12-03', '2026-12-07']);
    expect(blood?.occurrences.map((o) => o.start?.date)).toStrictEqual(['2026-12-05', '2026-12-06']);
  });

  it('reads an end alone as a deadline and keeps a range past the window’s edge whole', () => {
    // Act
    const items = buildingWeekSchema.parse(dummy.data).buildings.flatMap((g) => g.items);
    const deadline = items.find((i) => i.notice.sourceId === 'sls-general');
    const exhibition = items.find((i) => i.title === '졸업작품전');

    // Assert
    expect(deadline?.occurrences).toStrictEqual([{ end: { date: '2026-12-01', time: '17:00' } }]);
    expect(exhibition?.occurrences).toStrictEqual([{ start: { date: '2026-11-28' }, end: { date: '2026-12-04' } }]);
  });

  it('keeps all of an item’s places and the notice’s department', () => {
    // Act
    const camp = buildingWeekSchema.parse(dummy.data).buildings[1].items[0];

    // Assert
    expect(camp.places.map((p) => p.name)).toStrictEqual(['33101호', '33102호']);
    expect(camp.notice.department).toBe('경영대학');
  });

  it('lists one notice under two buildings', () => {
    // Act
    const ids = buildingWeekSchema
      .parse(dummy.data)
      .buildings.filter((g) => g.items.some((i) => i.notice.sourceId === 'skku-notice05'))
      .map((g) => g.building.skkuId);

    // Assert
    expect(ids).toStrictEqual([27, 12]);
  });
});

describe('buildingWeekSchema against the server fixture', () => {
  const parsed = buildingWeekSchema.parse(live.data);

  it('reads the whole window without dropping a building or an item', () => {
    // Act
    const raw = live.data.buildings.map((g) => [g.building.skkuId, g.items.length]);

    // Assert
    expect(parsed.buildings.map((g) => [g.building.skkuId, g.items.length])).toStrictEqual(raw);
    expect([parsed.from, parsed.to]).toStrictEqual(['2026-12-01', '2026-12-07']);
  });

  it('keeps a facility with no number as a building with a null code', () => {
    // Act
    const facility = parsed.buildings.find((g) => g.building.code === null);

    // Assert
    expect(facility).toBeDefined();
  });

  it('keeps a weekly series as occurrences, a deadline with no start, and a range from before the window', () => {
    // Act
    const items = parsed.buildings.flatMap((g) => g.items);

    // Assert
    expect(items.some((i) => i.occurrences.length === 2)).toBe(true);
    expect(items.some((i) => i.occurrences.some((o) => o.start === undefined && o.end !== undefined))).toBe(true);
    expect(items.some((i) => i.occurrences.some((o) => o.start !== undefined && o.start.date < parsed.from))).toBe(true);
  });

  it('keeps a place named as its building and its room code', () => {
    // Act
    const names = parsed.buildings.flatMap((g) => g.items.flatMap((i) => i.places.map((p) => p.name)));

    // Assert
    expect(names).toContain('경영관 33101');
  });
});

describe('buildingWeekSchema tolerance', () => {
  it('drops only the item with an unknown status', () => {
    // Arrange
    const raw = week([item, { ...item, itemId: 'i2', status: 'postponed-sine-die' }, { ...item, itemId: 'i3' }]);

    // Act
    const items = buildingWeekSchema.parse(raw).buildings[0].items;

    // Assert
    expect(items.map((i) => i.itemId)).toStrictEqual(['i1', 'i3']);
  });

  it('drops an occurrence with no start and no end, and the item left with none', () => {
    // Arrange
    const raw = week([
      { ...item, occurrences: [{}, { end: { date: '2026-12-02' } }] },
      { ...item, itemId: 'i2', occurrences: [{}] },
      { ...item, itemId: 'i3', occurrences: [] },
    ]);

    // Act
    const items = buildingWeekSchema.parse(raw).buildings[0].items;

    // Assert
    expect(items.map((i) => [i.itemId, i.occurrences.length])).toStrictEqual([['i1', 1]]);
  });

  it('drops a building left with no readable item', () => {
    // Arrange
    const raw = week([{ ...item, status: 'unknown' }]);

    // Act & Assert
    expect(buildingWeekSchema.parse(raw).buildings).toStrictEqual([]);
  });

  it('reads an empty week, a null department and a missing code', () => {
    // Arrange
    const raw = {
      from: '2026-12-01',
      to: '2026-12-07',
      buildings: [{ building: { skkuId: 5, name: 'x', campus: 'nsc' }, items: [item] }],
    };

    // Act
    const parsed = buildingWeekSchema.parse(raw);

    // Assert
    expect(buildingWeekSchema.parse({ from: 'a', to: 'b', buildings: [] }).buildings).toStrictEqual([]);
    expect(parsed.buildings[0].building.code).toBeNull();
    expect(parsed.buildings[0].items[0].notice.department).toBeNull();
  });

  it('drops a building of an unknown campus alone', () => {
    // Arrange
    const raw = {
      from: '2026-12-01',
      to: '2026-12-07',
      buildings: [{ building: { skkuId: 5, name: 'x', code: null, campus: 'moon' }, items: [item] }, week([item]).buildings[0]],
    };

    // Act
    const parsed = buildingWeekSchema.parse(raw);

    // Assert
    expect(parsed.buildings.map((g) => g.building.skkuId)).toStrictEqual([12]);
  });
});
