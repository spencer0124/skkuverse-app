import { MS_PER_DAY, MS_PER_MINUTE } from '@skkuverse/shared';
import { BOOKING_WINDOW_DAYS, NOTE_MAX, TIME_STEP_MS } from './taxi.constants';
import {
  TAXI_REFUSAL_COPY,
  codePointLength,
  dateKeyStart,
  formatDay,
  hasLineBreak,
  isPlaceDetailValid,
  kstDateKey,
  kstDayStart,
} from './taxi.rules';
import type { TaxiCreateRequest, TaxiPlaceChoice, TaxiPlaceRequest } from './taxi.types';

export interface TaxiDraftPlace {
  choice: TaxiPlaceChoice | null;
  detail: string;
}

export interface TaxiDraft {
  from: TaxiDraftPlace;
  to: TaxiDraftPlace;
  dateKey: string;
  minute: number;
  note: string;
}

export type TaxiDraftIssue =
  | { field: 'from' | 'to'; reason: 'no-choice' | 'bad-detail' }
  | { field: 'note'; reason: 'bad-note' }
  | { field: 'when'; reason: 'depart-in-past' | 'depart-too-far' };

export type TaxiDraftField = TaxiDraftIssue['field'];

export type TaxiDraftCheck = { ok: true; request: TaxiCreateRequest } | { ok: false; issues: TaxiDraftIssue[] };

export interface TaxiDateChoice {
  key: string;
  label: string;
  startMs: number;
}

const MINUTES_PER_DAY = MS_PER_DAY / MS_PER_MINUTE;
const STEP_MINUTES = TIME_STEP_MS / MS_PER_MINUTE;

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
  return {
    from: { choice: null, detail: '' },
    to: { choice: null, detail: '' },
    dateKey: kstDateKey(start),
    minute: minuteOfDay(start),
    note: '',
  };
}

export function toDepartAt(draft: Pick<TaxiDraft, 'dateKey' | 'minute'>): number {
  return dateKeyStart(draft.dateKey) + draft.minute * MS_PER_MINUTE;
}

export function isNoteValid(note: string): boolean {
  const trimmed = note.trim();
  return !hasLineBreak(trimmed) && codePointLength(trimmed) <= NOTE_MAX;
}

function whenIssue(draft: TaxiDraft, now: number): TaxiDraftIssue | null {
  if (!toDateChoices(now).some((choice) => choice.key === draft.dateKey)) return { field: 'when', reason: 'depart-too-far' };
  return toDepartAt(draft) <= now ? { field: 'when', reason: 'depart-in-past' } : null;
}

function placeIssue(field: 'from' | 'to', place: TaxiDraftPlace): TaxiDraftIssue | null {
  if (place.choice === null) return { field, reason: 'no-choice' };
  return isPlaceDetailValid(place.detail) ? null : { field, reason: 'bad-detail' };
}

function toPlaceRequest(choice: TaxiPlaceChoice, detail: string): TaxiPlaceRequest {
  const trimmed = detail.trim();
  return choice.label === null ? { group: choice.group, detail: trimmed } : { group: choice.group, label: choice.label, detail: trimmed };
}

export function validateDraft(draft: TaxiDraft, now: number): TaxiDraftCheck {
  const issues = [
    placeIssue('from', draft.from),
    placeIssue('to', draft.to),
    isNoteValid(draft.note) ? null : ({ field: 'note', reason: 'bad-note' } as const),
    whenIssue(draft, now),
  ].filter((issue): issue is TaxiDraftIssue => issue !== null);
  if (issues.length > 0 || draft.from.choice === null || draft.to.choice === null) return { ok: false, issues };
  return {
    ok: true,
    request: {
      from: toPlaceRequest(draft.from.choice, draft.from.detail),
      to: toPlaceRequest(draft.to.choice, draft.to.detail),
      departAt: toDepartAt(draft),
      note: draft.note.trim(),
    },
  };
}

const PLACE_ISSUE_COPY = {
  from: { 'no-choice': '출발 장소를 골라 주세요', 'bad-detail': '출발 장소를 적어 주세요' },
  to: { 'no-choice': '도착 장소를 골라 주세요', 'bad-detail': '도착 장소를 적어 주세요' },
} as const;

export function toIssueMessage(issue: TaxiDraftIssue): string {
  switch (issue.field) {
    case 'from':
    case 'to':
      return PLACE_ISSUE_COPY[issue.field][issue.reason];
    default:
      return TAXI_REFUSAL_COPY[issue.reason];
  }
}
