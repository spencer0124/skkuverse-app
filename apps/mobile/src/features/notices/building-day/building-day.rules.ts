import { toScheduleTimeText, toScheduleWhen } from '../notice-schedule.rules';
import type { Campus } from '@skkuverse/shared';
import type { NoticeScheduleStatus } from '../notice-schedule.types';
import type {
  BuildingDay,
  BuildingDayEntry,
  BuildingDayItem,
  BuildingDayPart,
  BuildingDayScreenRow,
  BuildingDayScreenSection,
  BuildingDayScreenWhen,
} from './building-day.types';

const PART_ORDER: readonly BuildingDayPart[] = ['allDay', 'deadline', 'timed'];
const MUTED_STATUSES: readonly NoticeScheduleStatus[] = ['cancelled', 'suspended'];
const ROOM_SEPARATOR = ', ';

/** WHY: one marker count per entry, and a building listed twice adds up rather than the later one winning. */
export function toBuildingCounts(day: BuildingDay): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const { building, items } of day.buildings) {
    const id = String(building.skkuId);
    counts.set(id, (counts.get(id) ?? 0) + items.length);
  }
  return counts;
}

export function toBuildingEntries(day: BuildingDay, skkuId: number): BuildingDayEntry[] {
  return day.buildings
    .filter(({ building }) => building.skkuId === skkuId)
    .flatMap(({ building, items }) => items.map((item) => ({ item, buildingName: building.name })));
}

/** WHY: an entry listed under two buildings of the campus is one entry, named for the building that holds more of the day. */
export function toCampusEntries(day: BuildingDay, campus: Campus): BuildingDayEntry[] {
  const seen = new Set<string>();
  return day.buildings
    .filter(({ building }) => building.campus === campus)
    .flatMap(({ building, items }) => items.map((item) => ({ item, buildingName: building.name })))
    .filter(({ item }) => {
      const key = itemKey(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function isMultiDay({ start, end }: BuildingDayItem): boolean {
  return start !== undefined && end !== undefined && end.date > start.date;
}

/** WHY: an end alone is a deadline; a date-only start, or a stretch over several days, is all day; the rest has a time. */
export function decideBuildingDayPart(item: BuildingDayItem): BuildingDayPart {
  if (item.start === undefined) return 'deadline';
  if (item.start.time === undefined || isMultiDay(item)) return 'allDay';
  return 'timed';
}

function itemKey(item: BuildingDayItem): string {
  return `${item.notice.sourceId}/${item.notice.articleNo}/${item.itemId}`;
}

function sortKey(item: BuildingDayItem, part: BuildingDayPart): string {
  if (part === 'deadline') return `${item.end?.date ?? ''} ${item.end?.time ?? ''}`;
  return `${item.start?.date ?? ''} ${item.start?.time ?? ''}`;
}

function compareItems(part: BuildingDayPart) {
  return (a: BuildingDayItem, b: BuildingDayItem): number => {
    const byTime = sortKey(a, part).localeCompare(sortKey(b, part));
    return byTime !== 0 ? byTime : itemKey(a).localeCompare(itemKey(b));
  };
}

/** WHY: a place named for the building itself says nothing the sheet's header does not; the server keeps it, so the sheet drops it. */
function toRooms(item: BuildingDayItem, buildingName: string | null): string | null {
  const names = item.places
    .filter((place) => place.name === null || place.name !== buildingName)
    .map((place) => place.name ?? place.text)
    .filter((name) => name !== '');
  const unique = [...new Set(names)];
  return unique.length > 0 ? unique.join(ROOM_SEPARATOR) : null;
}

const TIME_RANGE_SEPARATOR = '–';

function toWhen(item: BuildingDayItem, part: BuildingDayPart, now: Date): BuildingDayScreenWhen {
  if (part === 'timed') {
    const [start = '', end = null] = (toScheduleTimeText(item) ?? '').split(TIME_RANGE_SEPARATOR);
    return { kind: 'time', start, end };
  }
  if (part === 'deadline') {
    const time = item.end?.time ?? null;
    return { kind: 'deadline', time, when: time === null ? toScheduleWhen(item, now) : null };
  }
  return { kind: 'allDay', when: isMultiDay(item) ? toScheduleWhen(item, now) : null };
}

function toRow({ item, buildingName }: BuildingDayEntry, part: BuildingDayPart, now: Date): BuildingDayScreenRow {
  return {
    key: itemKey(item),
    sourceId: item.notice.sourceId,
    articleNo: item.notice.articleNo,
    title: item.title,
    department: item.notice.department,
    status: item.status,
    isMuted: MUTED_STATUSES.includes(item.status),
    buildingName,
    rooms: toRooms(item, buildingName),
    when: toWhen(item, part, now),
  };
}

/** WHY: all day, then deadlines, then timed entries by start; no event filter, and a cancelled entry stays in its place. */
export function toBuildingDaySections(entries: readonly BuildingDayEntry[], now: Date): BuildingDayScreenSection[] {
  return PART_ORDER.flatMap((part) => {
    const rows = entries
      .filter(({ item }) => decideBuildingDayPart(item) === part)
      .sort((a, b) => compareItems(part)(a.item, b.item))
      .map((entry) => toRow(entry, part, now));
    return rows.length > 0 ? [{ part, rows }] : [];
  });
}
