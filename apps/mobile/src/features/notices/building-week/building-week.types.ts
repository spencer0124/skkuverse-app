import type { Campus } from '@skkuverse/shared';
import type { NoticeSchedulePlace, NoticeSchedulePoint, NoticeScheduleStatus } from '../notice-schedule.types';

export interface BuildingWeekBuilding {
  skkuId: number;
  name: string;
  code: string | null;
  campus: Campus;
}

export interface BuildingWeekNotice {
  sourceId: string;
  articleNo: number;
  title: string;
  department: string | null;
}

/** WHY: an end alone is a deadline, and a date-only start is all day; an occurrence keeps its full range, past the window's edges too. */
export interface BuildingWeekOccurrence {
  start?: NoticeSchedulePoint;
  end?: NoticeSchedulePoint;
}

/** WHY: one item per notice, item and building for the whole window, with every occurrence that touches it in time order. */
export interface BuildingWeekItem {
  notice: BuildingWeekNotice;
  itemId: string;
  title: string;
  status: NoticeScheduleStatus;
  places: NoticeSchedulePlace[];
  occurrences: BuildingWeekOccurrence[];
}

export interface BuildingWeekGroup {
  building: BuildingWeekBuilding;
  items: BuildingWeekItem[];
}

export interface BuildingWeek {
  from: string;
  to: string;
  buildings: BuildingWeekGroup[];
}

/** WHY: a row names its building, which the item alone does not, and the building's name and code are what a place name is read against. */
export interface BuildingWeekEntry {
  item: BuildingWeekItem;
  buildingName: string;
  buildingCode: string | null;
}

export type BuildingWeekPhase = 'ongoing' | 'upcoming' | 'past';

export type BuildingWeekPart = 'allDay' | 'deadline' | 'timed';

export type BuildingWeekAccess = 'pending' | 'signedIn' | 'signedOut';

export type BuildingWeekDay =
  | { kind: 'today' }
  | { kind: 'tomorrow' }
  | { kind: 'weekday'; weekday: number };

/** WHY: the time column's two lines, read off the occurrence in `now`'s Seoul day; the words are the hook's. */
export type BuildingWeekScreenWhen =
  | { kind: 'time'; time: string; day: BuildingWeekDay }
  | { kind: 'allDay'; day: BuildingWeekDay }
  | { kind: 'until'; month: number; day: number; startDay: BuildingWeekDay | null }
  | { kind: 'deadline'; time: string | null; day: BuildingWeekDay };

/** WHY: one day of a building's whole calendar, with every row that falls on it. */
export interface BuildingCalendarDay {
  date: string;
  month: number;
  dayOfMonth: number;
  weekday: number;
  rows: BuildingWeekScreenRow[];
}

export interface BuildingWeekScreenRow {
  key: string;
  sourceId: string;
  articleNo: number;
  title: string;
  department: string | null;
  status: NoticeScheduleStatus;
  isMuted: boolean;
  isToday: boolean;
  buildingName: string;
  rooms: string | null;
  when: BuildingWeekScreenWhen;
  /** WHY: the day of the month the day word is about, for a date tile: today's while the entry is under way. */
  dayOfMonth: number;
  moreSessions: number;
}

/** WHY: a building of the root sheet holds its nearest few rows, the very rows of its own sheet, and how many more its sheet lists. */
export interface BuildingWeekScreenBuilding {
  skkuId: number;
  name: string;
  count: number;
  rows: BuildingWeekScreenRow[];
  moreCount: number;
}
