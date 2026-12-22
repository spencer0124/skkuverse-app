import { decideTaxiStatus, formatDay, isRecruiting, kstDateKey } from './taxi.rules';
import type { TaxiBoardFilters, TaxiBoardRow, TaxiPost } from './taxi.types';

export const NO_BOARD_FILTERS: TaxiBoardFilters = {
  hidePast: false,
  recruitingOnly: false,
  route: null,
  dateKey: null,
  placeLabel: null,
};

const UPCOMING_TITLE = '다가오는 팟';
const PAST_TITLE = '지난 팟';

const byId = (a: TaxiPost, b: TaxiPost) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const departureAsc = (a: TaxiPost, b: TaxiPost) => a.departTo - b.departTo || byId(a, b);
const departureDesc = (a: TaxiPost, b: TaxiPost) => b.departTo - a.departTo || byId(a, b);

export function uniqueById(posts: readonly TaxiPost[]): TaxiPost[] {
  const seen = new Set<string>();
  return posts.filter((post) => {
    if (seen.has(post.id)) return false;
    seen.add(post.id);
    return true;
  });
}

function coversDate(post: TaxiPost, dateKey: string): boolean {
  return kstDateKey(post.departFrom) <= dateKey && dateKey <= kstDateKey(post.departTo);
}

export function applyBoardFilters(posts: readonly TaxiPost[], filters: TaxiBoardFilters, now: number): TaxiPost[] {
  return posts.filter((post) => {
    const status = decideTaxiStatus(post, now);
    if (filters.hidePast && status.isPast) return false;
    if (filters.recruitingOnly && !isRecruiting(status)) return false;
    if (filters.route !== null && post.route !== filters.route) return false;
    if (filters.dateKey !== null && !coversDate(post, filters.dateKey)) return false;
    if (filters.placeLabel !== null && post.place.label !== filters.placeLabel) return false;
    return true;
  });
}

export function hasActiveFilter(filters: TaxiBoardFilters): boolean {
  return filters.route !== null || filters.dateKey !== null || filters.placeLabel !== null;
}

function sectioned(posts: readonly TaxiPost[], now: number): TaxiBoardRow[] {
  const upcoming = posts.filter((post) => post.departTo >= now).sort(departureAsc);
  const past = posts.filter((post) => post.departTo < now).sort(departureDesc);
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

export interface TaxiFilterOptions {
  dates: { key: string; label: string }[];
  places: string[];
}

export function toFilterOptions(posts: readonly TaxiPost[], route: TaxiBoardFilters['route']): TaxiFilterOptions {
  const inRoute = uniqueById(posts).filter((post) => route === null || post.route === route);
  const dates = new Map<string, string>();
  for (const post of [...inRoute].sort((a, b) => a.departFrom - b.departFrom)) {
    dates.set(kstDateKey(post.departFrom), formatDay(post.departFrom));
  }
  const counts = new Map<string, number>();
  for (const post of inRoute) counts.set(post.place.label, (counts.get(post.place.label) ?? 0) + 1);
  const places = [...counts.keys()].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || (a < b ? -1 : 1));
  return { dates: [...dates].map(([key, label]) => ({ key, label })), places };
}
