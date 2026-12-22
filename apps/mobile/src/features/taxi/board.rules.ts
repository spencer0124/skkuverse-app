import { dateKeyStart, decideTaxiStatus, formatDay, isRecruiting, kstDateKey, toChoiceLabel } from './taxi.rules';
import type { TaxiBoardFilters, TaxiBoardRow, TaxiBoardTab, TaxiPlaceChoice, TaxiPost } from './taxi.types';

export const NO_BOARD_FILTERS: TaxiBoardFilters = {
  recruitingOnly: false,
  fromChoice: null,
  toChoice: null,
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
    if (filters.recruitingOnly && !isRecruiting(status)) return false;
    if (filters.fromChoice !== null && post.from.group !== filters.fromChoice.group) return false;
    if (filters.toChoice !== null && post.to.group !== filters.toChoice.group) return false;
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

export interface TaxiEmptyState {
  title: string;
  description: string;
  resetsFilters: boolean;
}

const EMPTY_BOARD: TaxiEmptyState = { title: '아직 같이 탈 택시가 없어요', description: '먼저 모집하고 택시비를 나눠 보세요', resetsFilters: false };
const EMPTY_FILTERED: TaxiEmptyState = { title: '조건에 맞는 택시가 없어요', description: '원하는 택시가 없으면 직접 모집해 보세요', resetsFilters: true };
const EMPTY_HISTORY: TaxiEmptyState = {
  title: '아직 내 택시가 없어요',
  description: '모집하거나 참여한 택시를 여기서 볼 수 있어요',
  resetsFilters: false,
};

export function toEmptyState(tab: TaxiBoardTab, filters: TaxiBoardFilters): TaxiEmptyState {
  if (tab === 'history') return EMPTY_HISTORY;
  const hasFilter = filters.recruitingOnly || filters.fromChoice !== null || filters.toChoice !== null || filters.dateKey !== null;
  return hasFilter ? EMPTY_FILTERED : EMPTY_BOARD;
}

export type TaxiFilterKey = 'from' | 'to' | 'date';

export interface TaxiFilterOption {
  value: string;
  label: string;
}

const FILTER_TITLES = { from: '출발지', to: '도착지', date: '날짜' } as const satisfies Record<TaxiFilterKey, string>;

export function toDateOptions(posts: readonly TaxiPost[]): TaxiFilterOption[] {
  const labelByKey = new Map<string, string>();
  for (const post of [...uniqueById(posts)].sort(departureAsc)) {
    labelByKey.set(kstDateKey(post.departAt), formatDay(post.departAt));
  }
  return [...labelByKey].map(([value, label]) => ({ value, label }));
}

export interface TaxiFilterLabel {
  text: string;
  isSet: boolean;
}

export function toFilterLabels(filters: TaxiBoardFilters): Record<TaxiFilterKey, TaxiFilterLabel> {
  const label = (key: TaxiFilterKey, value: string | null): TaxiFilterLabel =>
    value === null ? { text: FILTER_TITLES[key], isSet: false } : { text: value, isSet: true };
  return {
    from: label('from', filters.fromChoice && `${toChoiceLabel(filters.fromChoice)} 출발`),
    to: label('to', filters.toChoice && `${toChoiceLabel(filters.toChoice)} 도착`),
    date: label('date', filters.dateKey && formatDay(dateKeyStart(filters.dateKey))),
  };
}

export function toFilterSheet(key: TaxiFilterKey, filters: TaxiBoardFilters, choices: readonly TaxiPlaceChoice[], dateOptions: TaxiFilterOption[]) {
  const selected = { from: filters.fromChoice?.group ?? null, to: filters.toChoice?.group ?? null, date: filters.dateKey }[key];
  const options = key === 'date' ? dateOptions : choices.map((choice) => ({ value: choice.group, label: toChoiceLabel(choice) }));
  return { key, title: FILTER_TITLES[key], selected, options };
}

export function withFilterPick(
  filters: TaxiBoardFilters,
  key: TaxiFilterKey,
  value: string | null,
  choices: readonly TaxiPlaceChoice[],
): TaxiBoardFilters {
  if (key === 'date') return { ...filters, dateKey: value };
  const choice = choices.find((candidate) => candidate.group === value) ?? null;
  return key === 'from' ? { ...filters, fromChoice: choice } : { ...filters, toChoice: choice };
}
