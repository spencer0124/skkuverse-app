import { MS_PER_DAY, MS_PER_MINUTE } from '@skkuverse/shared';
import { BOOKING_WINDOW_DAYS, NOTE_MAX, PLACE_TEXT_MAX, TAXI_ROUTE_DEPARTURE, TIME_STEP_MS } from './taxi.constants';
import { codePointLength, formatDay, hasLineBreak, kstDateKey, kstDayStart, type TaxiRefusalReason } from './taxi.rules';
import type { TaxiCreateRequest, TaxiRoute, TaxiSpot } from './taxi.types';

export type TaxiDraftSpot = { kind: 'listed'; id: string; label: string } | { kind: 'custom'; text: string };

export interface TaxiDraft {
  route: TaxiRoute;
  spot: TaxiDraftSpot | null;
  dateKey: string;
  fromMinute: number;
  toMinute: number;
  note: string;
}

export type TaxiDraftCheck = { ok: true; request: TaxiCreateRequest } | { ok: false; reason: TaxiRefusalReason };

export interface TaxiDateChoice {
  key: string;
  label: string;
  startMs: number;
}

const MINUTES_PER_DAY = MS_PER_DAY / MS_PER_MINUTE;
const STEP_MINUTES = TIME_STEP_MS / MS_PER_MINUTE;
const DEFAULT_SPAN_MINUTES = 30;

export const TIME_SLOTS: readonly number[] = Array.from({ length: MINUTES_PER_DAY / STEP_MINUTES }, (_, i) => i * STEP_MINUTES);

export function formatMinute(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}

export function toDateChoices(now: number): TaxiDateChoice[] {
  const today = kstDayStart(now);
  return Array.from({ length: BOOKING_WINDOW_DAYS + 1 }, (_, i) => {
    const startMs = today + i * MS_PER_DAY;
    return { key: kstDateKey(startMs), label: formatDay(startMs), startMs };
  });
}

function minuteOfDay(epochMs: number): number {
  return Math.floor((epochMs - kstDayStart(epochMs)) / MS_PER_MINUTE);
}

export function toDefaultDraft(now: number): TaxiDraft {
  const start = Math.ceil(now / TIME_STEP_MS) * TIME_STEP_MS;
  const fromMinute = minuteOfDay(start);
  return {
    route: 'hssc_to_nsc',
    spot: null,
    dateKey: kstDateKey(start),
    fromMinute,
    toMinute: (fromMinute + DEFAULT_SPAN_MINUTES) % MINUTES_PER_DAY,
    note: '',
  };
}

export function toDraftWithRoute(draft: TaxiDraft, route: TaxiRoute): TaxiDraft {
  if (route === draft.route) return draft;
  return { ...draft, route, spot: draft.spot?.kind === 'listed' ? null : draft.spot };
}

export function spotsOfDeparture(spots: readonly TaxiSpot[], route: TaxiRoute): TaxiSpot[] {
  return spots.filter((spot) => spot.campus === TAXI_ROUTE_DEPARTURE[route]);
}

export function toDepartRange(draft: Pick<TaxiDraft, 'dateKey' | 'fromMinute' | 'toMinute'>): { departFrom: number; departTo: number } {
  const dayStart = Date.parse(`${draft.dateKey}T00:00:00+09:00`);
  const departFrom = dayStart + draft.fromMinute * MS_PER_MINUTE;
  const passesMidnight = draft.toMinute < draft.fromMinute;
  return { departFrom, departTo: dayStart + (draft.toMinute + (passesMidnight ? MINUTES_PER_DAY : 0)) * MS_PER_MINUTE };
}

export function isNoteValid(note: string): boolean {
  const trimmed = note.trim();
  return !hasLineBreak(trimmed) && codePointLength(trimmed) <= NOTE_MAX;
}

function checkSpot(spot: TaxiDraftSpot | null): TaxiRefusalReason | null {
  if (spot === null) return 'bad-place';
  if (spot.kind === 'listed') return null;
  const text = spot.text.trim();
  return text === '' || hasLineBreak(text) || codePointLength(text) > PLACE_TEXT_MAX ? 'bad-place' : null;
}

export function validateDraft(draft: TaxiDraft, now: number): TaxiDraftCheck {
  const spotRefusal = checkSpot(draft.spot);
  if (spotRefusal !== null || draft.spot === null) return { ok: false, reason: spotRefusal ?? 'bad-place' };
  if (!isNoteValid(draft.note)) return { ok: false, reason: 'bad-note' };
  if (!toDateChoices(now).some((choice) => choice.key === draft.dateKey)) return { ok: false, reason: 'depart-too-far' };
  const { departFrom, departTo } = toDepartRange(draft);
  if (departTo <= now) return { ok: false, reason: 'depart-in-past' };
  const base = { route: draft.route, departFrom, departTo, note: draft.note.trim() };
  const request: TaxiCreateRequest =
    draft.spot.kind === 'listed'
      ? { ...base, place: { id: draft.spot.id, label: draft.spot.label } }
      : { ...base, placeText: draft.spot.text.trim() };
  return { ok: true, request };
}
