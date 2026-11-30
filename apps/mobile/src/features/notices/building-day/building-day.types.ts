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

export type BuildingDayPart = 'allDay' | 'deadline' | 'timed';

export type BuildingDayScreenWhen =
  | { kind: 'time'; text: string }
  | { kind: 'allDay' }
  | { kind: 'until'; time: string }
  | { kind: 'schedule'; when: NoticeScheduleWhen };

export interface BuildingDayScreenRow {
  key: string;
  sourceId: string;
  articleNo: number;
  title: string;
  department: string | null;
  status: NoticeScheduleStatus;
  isMuted: boolean;
  rooms: string | null;
  when: BuildingDayScreenWhen;
}

export interface BuildingDayScreenSection {
  part: BuildingDayPart;
  rows: BuildingDayScreenRow[];
}
