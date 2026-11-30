import type { Campus } from '@skkuverse/shared';
import type { NoticeSchedulePlace, NoticeSchedulePoint, NoticeScheduleStatus, NoticeScheduleWhen } from '../notice-schedule.types';

export interface BuildingDayBuilding {
  skkuId: number;
  name: string;
  code: string | null;
  campus: Campus;
}

export interface BuildingDayNotice {
  sourceId: string;
  articleNo: number;
  title: string;
  department: string | null;
}

/** WHY: an end alone is a deadline, and a date-only start is all day; the occurrence may span days. */
export interface BuildingDayItem {
  notice: BuildingDayNotice;
  itemId: string;
  title: string;
  status: NoticeScheduleStatus;
  start?: NoticeSchedulePoint;
  end?: NoticeSchedulePoint;
  places: NoticeSchedulePlace[];
}

export interface BuildingDayGroup {
  building: BuildingDayBuilding;
  items: BuildingDayItem[];
}

export interface BuildingDay {
  date: string;
  buildings: BuildingDayGroup[];
}

/** WHY: a row names its building, which the item alone does not, since a list over a campus mixes buildings. */
export interface BuildingDayEntry {
  item: BuildingDayItem;
  buildingName: string;
}

export type BuildingDayPart = 'allDay' | 'deadline' | 'timed';

/** WHY: `when` words a stretch or a deadline that the time column cannot hold, and is null where the column says it all. */
export type BuildingDayScreenWhen =
  | { kind: 'time'; start: string; end: string | null }
  | { kind: 'allDay'; when: NoticeScheduleWhen | null }
  | { kind: 'deadline'; time: string | null; when: NoticeScheduleWhen | null };

export interface BuildingDayScreenRow {
  key: string;
  sourceId: string;
  articleNo: number;
  title: string;
  department: string | null;
  status: NoticeScheduleStatus;
  isMuted: boolean;
  buildingName: string;
  rooms: string | null;
  when: BuildingDayScreenWhen;
}

export interface BuildingDayScreenSection {
  part: BuildingDayPart;
  rows: BuildingDayScreenRow[];
}
