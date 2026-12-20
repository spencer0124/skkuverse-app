import { KST_OFFSET_MS, kstDate, type AuthState, type Campus } from '@skkuverse/shared';
import type { NoticeScheduleStatus } from '../notice-schedule.types';
import type {
  BuildingWeek,
  BuildingCalendarDay,
  BuildingWeekAccess,
  BuildingWeekBuilding,
  BuildingWeekDay,
  BuildingWeekEntry,
  BuildingWeekItem,
  BuildingWeekOccurrence,
  BuildingWeekPart,
  BuildingWeekPhase,
  BuildingWeekScreenBuilding,
  BuildingWeekScreenRow,
  BuildingWeekScreenWhen,
} from './building-week.types';

const MS_PER_DAY = 86_400_000;
const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const TIME_RE = /^(\d{1,2}):(\d{2})$/;
const ROOM_SEPARATOR = ', ';
const MUTED_STATUSES: readonly NoticeScheduleStatus[] = ['cancelled', 'suspended'];
const PHASE_RANK: Record<BuildingWeekPhase, number> = { ongoing: 0, upcoming: 1, past: 2 };
/** WHY: the root sheet shows a building's nearest few entries; the rest wait in its own sheet. */
export const MAX_CAMPUS_BUILDING_ROWS = 3;
const PART_RANK: Record<BuildingWeekPart, number> = { allDay: 0, deadline: 1, timed: 2 };

interface Clock {
  today: string;
  tomorrow: string;
  minutes: number;
}

function toClock(now: Date): Clock {
  const ms = now.getTime();
  return {
    today: kstDate(ms),
    tomorrow: kstDate(ms + MS_PER_DAY),
    minutes: Math.floor(((ms + KST_OFFSET_MS) % MS_PER_DAY) / MS_PER_MINUTE),
  };
}

function minutesOf(time: string | undefined): number | null {
  if (time === undefined) return null;
  const match = TIME_RE.exec(time);
  return match === null ? null : Number(match[1]) * MINUTES_PER_HOUR + Number(match[2]);
}

const CALENDAR_META_SEPARATOR = ' · ';

/** WHY: the meta line of a calendar row reads time, then room, then the sessions after it; a part a row lacks leaves no gap. */
export function toCalendarMeta(parts: readonly (string | null)[]): string | null {
  const shown = parts.filter((part): part is string => part !== null && part !== '');
  return shown.length === 0 ? null : shown.join(CALENDAR_META_SEPARATOR);
}

function weekdayOf(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function toDay(date: string, clock: Clock): BuildingWeekDay {
  if (date === clock.today) return { kind: 'today' };
  if (date === clock.tomorrow) return { kind: 'tomorrow' };
  return { kind: 'weekday', weekday: weekdayOf(date) };
}

function itemKey(item: BuildingWeekItem): string {
  return `${item.notice.sourceId}/${item.notice.articleNo}/${item.itemId}`;
}

interface Merged {
  building: BuildingWeekBuilding;
  items: BuildingWeekItem[];
}

/** WHY: a building listed twice is one building, and an item listed twice in it counts once, so a marker never counts more than its sheet lists. */
function toMergedBuildings(week: BuildingWeek): Map<number, Merged> {
  const merged = new Map<number, Merged>();
  for (const { building, items } of week.buildings) {
    const entry = merged.get(building.skkuId) ?? { building, items: [] };
    const seen = new Set(entry.items.map(itemKey));
    for (const item of items) {
      if (seen.has(itemKey(item))) continue;
      seen.add(itemKey(item));
      entry.items.push(item);
    }
    merged.set(building.skkuId, entry);
  }
  return merged;
}

export function toBuildingCounts(week: BuildingWeek): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const [skkuId, { items }] of toMergedBuildings(week)) counts.set(String(skkuId), items.length);
  return counts;
}

export function toBuildingEntries(week: BuildingWeek, skkuId: number): BuildingWeekEntry[] {
  const found = toMergedBuildings(week).get(skkuId);
  return found === undefined ? [] : found.items.map((item) => ({ item, buildingName: found.building.name, buildingCode: found.building.code }));
}

function isMultiDay({ start, end }: BuildingWeekOccurrence): boolean {
  return start !== undefined && end !== undefined && end.date > start.date;
}

/** WHY: an end alone is a deadline; a date-only start is all day; the rest has a time. */
export function decideBuildingWeekPart(occurrence: BuildingWeekOccurrence): BuildingWeekPart {
  if (occurrence.start === undefined) return 'deadline';
  return occurrence.start.time === undefined || isMultiDay(occurrence) ? 'allDay' : 'timed';
}

/** WHY: day granularity, but a point with a time is over once that minute has come; a deadline is never under way, only ahead or over. */
export function decideBuildingWeekPhase(occurrence: BuildingWeekOccurrence, now: Date): BuildingWeekPhase {
  return decidePhase(occurrence, toClock(now));
}

function decidePhase({ start, end }: BuildingWeekOccurrence, clock: Clock): BuildingWeekPhase {
  const first = start ?? end;
  const last = end ?? start;
  if (first === undefined || last === undefined) return 'past';
  const lastMinutes = minutesOf(last.time);
  if (clock.today > last.date || (clock.today === last.date && lastMinutes !== null && clock.minutes >= lastMinutes)) {
    return 'past';
  }
  if (start === undefined) return 'upcoming';
  const firstMinutes = minutesOf(first.time);
  if (clock.today < first.date || (clock.today === first.date && firstMinutes !== null && clock.minutes < firstMinutes)) {
    return 'upcoming';
  }
  return 'ongoing';
}

/** WHY: an end-only occurrence is placed by its end, so a deadline sorts at the moment it falls due. */
function sortKeyOf(occurrence: BuildingWeekOccurrence, part: BuildingWeekPart): string {
  if (part === 'deadline') return `${occurrence.end?.date ?? ''} ${occurrence.end?.time ?? '23:59'}`;
  return `${occurrence.start?.date ?? ''} ${occurrence.start?.time ?? '00:00'}`;
}

export interface BuildingWeekPick {
  entry: BuildingWeekEntry;
  occurrence: BuildingWeekOccurrence;
  phase: BuildingWeekPhase;
  part: BuildingWeekPart;
  sortKey: string;
  moreSessions: number;
}

/** WHY: the item's next relevant occurrence is the first that is not over; an item whose every occurrence is over keeps its last, as a past one. */
function pick(entry: BuildingWeekEntry, clock: Clock): BuildingWeekPick {
  const { occurrences } = entry.item;
  const phases = occurrences.map((occurrence) => decidePhase(occurrence, clock));
  const next = phases.findIndex((phase) => phase !== 'past');
  const index = next === -1 ? occurrences.length - 1 : next;
  const occurrence = occurrences[index];
  const part = decideBuildingWeekPart(occurrence);
  return {
    entry,
    occurrence,
    phase: next === -1 ? 'past' : phases[index],
    part,
    sortKey: sortKeyOf(occurrence, part),
    moreSessions: next === -1 ? 0 : phases.slice(index + 1).filter((phase) => phase !== 'past').length,
  };
}

/** WHY: under way first, then by start; on a tie all day comes before a deadline before a timed entry; what is over sinks. */
function compareNearest(a: BuildingWeekPick, b: BuildingWeekPick): number {
  const byPhase = PHASE_RANK[a.phase] - PHASE_RANK[b.phase];
  if (byPhase !== 0) return byPhase;
  const byStart = a.phase === 'upcoming' ? a.sortKey.localeCompare(b.sortKey) : 0;
  if (byStart !== 0) return byStart;
  const byPart = PART_RANK[a.part] - PART_RANK[b.part];
  if (byPart !== 0) return byPart;
  const bySortKey = a.sortKey.localeCompare(b.sortKey);
  return bySortKey !== 0 ? bySortKey : itemKey(a.entry.item).localeCompare(itemKey(b.entry.item));
}

export function toNearestPicks(entries: readonly BuildingWeekEntry[], now: Date): BuildingWeekPick[] {
  const clock = toClock(now);
  return entries.map((entry) => pick(entry, clock)).sort(compareNearest);
}

/**
 * WHY: the server names a place as its building and then its room code, and the sheet is that building's, so the building's name
 * is cut off; a name that is the building itself, bare or with its number, says nothing the header does not.
 */
function toRoomName(place: BuildingWeekItem['places'][number], entry: BuildingWeekEntry): string | null {
  if (place.name === null) return place.text === '' ? null : place.text;
  if (place.name === entry.buildingName) return null;
  const prefix = `${entry.buildingName} `;
  const room = place.name.startsWith(prefix) ? place.name.slice(prefix.length) : place.name;
  return room === '' || room === entry.buildingCode ? null : room;
}

function toRooms(entry: BuildingWeekEntry): string | null {
  const names = entry.item.places.map((place) => toRoomName(place, entry)).filter((name) => name !== null);
  const unique = [...new Set(names)];
  return unique.length > 0 ? unique.join(ROOM_SEPARATOR) : null;
}

function toWhen({ occurrence, phase, part }: BuildingWeekPick, clock: Clock): BuildingWeekScreenWhen {
  const { start, end } = occurrence;
  if (part === 'deadline') return { kind: 'deadline', time: end?.time ?? null, day: toDay(end?.date ?? '', clock) };
  const startDate = start?.date ?? '';
  if (end !== undefined && isMultiDay(occurrence)) {
    const [, month, day] = end.date.split('-').map(Number);
    return { kind: 'until', month, day, startDay: phase === 'ongoing' ? null : toDay(startDate, clock) };
  }
  if (part === 'allDay') return { kind: 'allDay', day: toDay(startDate, clock) };
  return { kind: 'time', time: start?.time ?? '', day: toDay(startDate, clock) };
}

/** WHY: a range under way sits on today, a deadline on the day it falls due, and anything else on its start. */
function dateOfPick({ occurrence, phase, part }: BuildingWeekPick, clock: Clock): string {
  if (phase === 'ongoing') return clock.today;
  return (part === 'deadline' ? occurrence.end?.date : occurrence.start?.date) ?? clock.today;
}

function toDayOfMonth(pickOf: BuildingWeekPick, clock: Clock): number {
  return Number(dateOfPick(pickOf, clock).slice(8, 10));
}

function isPickToday(pickOf: BuildingWeekPick, clock: Clock): boolean {
  if (pickOf.phase === 'past') return false;
  const first = pickOf.occurrence.start ?? pickOf.occurrence.end;
  return pickOf.phase === 'ongoing' || first?.date === clock.today;
}

function toRow(pickOf: BuildingWeekPick, clock: Clock): BuildingWeekScreenRow {
  const { item, buildingName } = pickOf.entry;
  return {
    key: itemKey(item),
    sourceId: item.notice.sourceId,
    articleNo: item.notice.articleNo,
    title: item.title,
    department: item.notice.department,
    status: item.status,
    isMuted: MUTED_STATUSES.includes(item.status) || pickOf.phase === 'past',
    isToday: isPickToday(pickOf, clock),
    buildingName,
    rooms: toRooms(pickOf.entry),
    when: toWhen(pickOf, clock),
    dayOfMonth: toDayOfMonth(pickOf, clock),
    moreSessions: pickOf.moreSessions,
  };
}

function pickAt(entry: BuildingWeekEntry, occurrence: BuildingWeekOccurrence, clock: Clock): BuildingWeekPick {
  const part = decideBuildingWeekPart(occurrence);
  return { entry, occurrence, phase: decidePhase(occurrence, clock), part, sortKey: sortKeyOf(occurrence, part), moreSessions: 0 };
}

function compareInDay(a: BuildingWeekPick & { index: number }, b: BuildingWeekPick & { index: number }): number {
  return (
    a.sortKey.localeCompare(b.sortKey) ||
    PART_RANK[a.part] - PART_RANK[b.part] ||
    itemKey(a.entry.item).localeCompare(itemKey(b.entry.item)) ||
    a.index - b.index
  );
}

/** WHY: the page of one building lists every occurrence the week holds, each on its own day, where the sheet shows an item once, at its next one. */
export function toBuildingCalendarDays(entries: readonly BuildingWeekEntry[], now: Date): BuildingCalendarDay[] {
  const clock = toClock(now);
  const byDate = new Map<string, (BuildingWeekPick & { index: number })[]>();
  for (const entry of entries) {
    entry.item.occurrences.forEach((occurrence, index) => {
      const pickOf = pickAt(entry, occurrence, clock);
      const date = dateOfPick(pickOf, clock);
      byDate.set(date, [...(byDate.get(date) ?? []), { ...pickOf, index }]);
    });
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, picks]) => {
      const [, month, dayOfMonth] = date.split('-').map(Number);
      return {
        date,
        month,
        dayOfMonth,
        weekday: weekdayOf(date),
        rows: picks.sort(compareInDay).map((pickOf) => ({ ...toRow(pickOf, clock), key: `${itemKey(pickOf.entry.item)}/${pickOf.index}` })),
      };
    });
}

/** WHY: one list, nearest first, with no group; a cancelled or finished entry stays in its place and is muted. */
export function toBuildingWeekRows(entries: readonly BuildingWeekEntry[], now: Date): BuildingWeekScreenRow[] {
  const clock = toClock(now);
  return toNearestPicks(entries, now).map((pickOf) => toRow(pickOf, clock));
}

/** WHY: the most items first, and on a tie the building whose nearest item is nearer, then the id so the order never shifts. */
export function toCampusBuildings(week: BuildingWeek, campus: Campus, now: Date): BuildingWeekScreenBuilding[] {
  const clock = toClock(now);
  return [...toMergedBuildings(week).values()]
    .filter(({ building }) => building.campus === campus)
    .map(({ building, items }) => ({
      building,
      picks: toNearestPicks(
        items.map((item) => ({ item, buildingName: building.name, buildingCode: building.code })),
        now,
      ),
    }))
    .sort((a, b) => b.picks.length - a.picks.length || compareNearest(a.picks[0], b.picks[0]) || a.building.skkuId - b.building.skkuId)
    .map(({ building, picks }) => ({
      skkuId: building.skkuId,
      name: building.name,
      count: picks.length,
      rows: picks.slice(0, MAX_CAMPUS_BUILDING_ROWS).map((pickOf) => toRow(pickOf, clock)),
      moreCount: Math.max(0, picks.length - MAX_CAMPUS_BUILDING_ROWS),
    }));
}

/** WHY: the request carries the user's ID token, so the week is read only once a user is signed in. */
export function toBuildingWeekAccess({ isInitialized, uid }: Pick<AuthState, 'isInitialized' | 'uid'>): BuildingWeekAccess {
  if (uid !== null) return 'signedIn';
  return isInitialized ? 'signedOut' : 'pending';
}

/** WHY: signed out, nothing is requested, so the week shows as failed instead of loading for good. */
export function isBuildingWeekFailed(access: BuildingWeekAccess, isQueryError: boolean): boolean {
  return isQueryError || access === 'signedOut';
}
