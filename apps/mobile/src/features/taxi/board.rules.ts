import { TAXI_PLACE_GROUP_LABELS } from './taxi.constants';
import { TAXI_PLACE_GROUPS, dateKeyStart, decideTaxiStatus, formatDay, isPlaceGroup, isRecruiting, kstDateKey } from './taxi.rules';
import type { TaxiBoardFilters, TaxiBoardRow, TaxiPost } from './taxi.types';

export const NO_BOARD_FILTERS: TaxiBoardFilters = {
  hidePast: false,
  recruitingOnly: false,
  fromGroup: null,
  toGroup: null,
  dateKey: null,
};

const UPCOMING_TITLE = '다가오는 모집';
const PAST_TITLE = '지난 모집';

const byId = (a: TaxiPost, b: TaxiPost) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const departureAsc = (a: TaxiPost, b: TaxiPost) => a.departAt - b.departAt || byId(a, b);
const departureDesc = (a: TaxiPost, b: TaxiPost) => b.departAt - a.departAt || byId(a, b);

export function uniqueById(posts: readonly TaxiPost[]): TaxiPost[] {
  const seen = new Set<string>();
  return posts.filter((post) => {
    if (seen.has(post.id)) return false;
    seen.add(post.id);
    return true;
  });
}

export function applyBoardFilters(posts: readonly TaxiPost[], filters: TaxiBoardFilters, now: number): TaxiPost[] {
  return posts.filter((post) => {
    const status = decideTaxiStatus(post, now);
    if (filters.hidePast && status.isPast) return false;
    if (filters.recruitingOnly && !isRecruiting(status)) return false;
    if (filters.fromGroup !== null && post.from.group !== filters.fromGroup) return false;
    if (filters.toGroup !== null && post.to.group !== filters.toGroup) return false;
    if (filters.dateKey !== null && kstDateKey(post.departAt) !== filters.dateKey) return false;
    return true;
  });
}

function sectioned(posts: readonly TaxiPost[], now: number): TaxiBoardRow[] {
  const upcoming = posts.filter((post) => post.departAt >= now).sort(departureAsc);
  const past = posts.filter((post) => post.departAt < now).sort(departureDesc);
  const section = (id: string, title: string, items: TaxiPost[]): TaxiBoardRow[] =>
    items.length === 0
      ? []
      : [{ kind: 'header', id: `header:${id}`, title }, ...items.map((post): TaxiBoardRow => ({ kind: 'post', id: post.id, post }))];
  return [...section('upcoming', UPCOMING_TITLE, upcoming), ...section('past', PAST_TITLE, past)];
}

export function toBoardRows(posts: readonly TaxiPost[], filters: TaxiBoardFilters, now: number): TaxiBoardRow[] {
  return sectioned(applyBoardFilters(uniqueById(posts), filters, now), now);
}

export function toHistoryRows(posts: readonly TaxiPost[], now: number): TaxiBoardRow[] {
  return sectioned(uniqueById(posts), now);
}

export type TaxiFilterKey = 'from' | 'to' | 'date';

export interface TaxiFilterOption {
  value: string;
  label: string;
}

const FILTER_TITLES = { from: '출발지', to: '도착지', date: '날짜' } as const satisfies Record<TaxiFilterKey, string>;

const PLACE_OPTIONS: TaxiFilterOption[] = TAXI_PLACE_GROUPS.map((group) => ({ value: group, label: TAXI_PLACE_GROUP_LABELS[group] }));

export function toDateOptions(posts: readonly TaxiPost[]): TaxiFilterOption[] {
  const labelByKey = new Map<string, string>();
  for (const post of [...uniqueById(posts)].sort(departureAsc)) {
    labelByKey.set(kstDateKey(post.departAt), formatDay(post.departAt));
  }
  return [...labelByKey].map(([value, label]) => ({ value, label }));
}

export function toFilterLabels(filters: TaxiBoardFilters): Record<TaxiFilterKey, string> {
  return {
    from: filters.fromGroup === null ? FILTER_TITLES.from : `${TAXI_PLACE_GROUP_LABELS[filters.fromGroup]} 출발`,
    to: filters.toGroup === null ? FILTER_TITLES.to : `${TAXI_PLACE_GROUP_LABELS[filters.toGroup]} 도착`,
    date: filters.dateKey === null ? FILTER_TITLES.date : formatDay(dateKeyStart(filters.dateKey)),
  };
}

export function toFilterSheet(key: TaxiFilterKey, filters: TaxiBoardFilters, dateOptions: TaxiFilterOption[]) {
  const selected = { from: filters.fromGroup, to: filters.toGroup, date: filters.dateKey }[key];
  return { title: FILTER_TITLES[key], selected, options: key === 'date' ? dateOptions : PLACE_OPTIONS };
}

export function withFilterPick(filters: TaxiBoardFilters, key: TaxiFilterKey, value: string | null): TaxiBoardFilters {
  if (key === 'date') return { ...filters, dateKey: value };
  const group = isPlaceGroup(value) ? value : null;
  return key === 'from' ? { ...filters, fromGroup: group } : { ...filters, toGroup: group };
}
