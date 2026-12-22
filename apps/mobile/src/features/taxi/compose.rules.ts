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
  type TaxiRefusalReason,
} from './taxi.rules';
import type { TaxiCreateRequest, TaxiPlace } from './taxi.types';

export interface TaxiDraft {
  from: TaxiPlace;
  to: TaxiPlace;
  dateKey: string;
  minute: number;
  note: string;
}

export type TaxiDraftField = 'from' | 'to' | 'note' | 'when';

export interface TaxiDraftIssue {
  field: TaxiDraftField;
  reason: TaxiRefusalReason;
}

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
    from: { group: 'hssc', detail: '' },
    to: { group: 'nsc', detail: '' },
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

function whenIssue(draft: TaxiDraft, now: number): TaxiRefusalReason | null {
  if (!toDateChoices(now).some((choice) => choice.key === draft.dateKey)) return 'depart-too-far';
  return toDepartAt(draft) <= now ? 'depart-in-past' : null;
}

export function validateDraft(draft: TaxiDraft, now: number): TaxiDraftCheck {
  const checks: [TaxiDraftField, TaxiRefusalReason | null][] = [
    ['from', isPlaceDetailValid(draft.from.detail) ? null : 'bad-place'],
    ['to', isPlaceDetailValid(draft.to.detail) ? null : 'bad-place'],
    ['note', isNoteValid(draft.note) ? null : 'bad-note'],
    ['when', whenIssue(draft, now)],
  ];
  const issues = checks.flatMap(([field, reason]): TaxiDraftIssue[] => (reason === null ? [] : [{ field, reason }]));
  if (issues.length > 0) return { ok: false, issues };
  const trimmed = (place: TaxiPlace): TaxiPlace => ({ group: place.group, detail: place.detail.trim() });
  return {
    ok: true,
    request: { from: trimmed(draft.from), to: trimmed(draft.to), departAt: toDepartAt(draft), note: draft.note.trim() },
  };
}

const DETAIL_ISSUE_COPY = {
  from: '출발 장소를 입력해 주세요',
  to: '도착 장소를 입력해 주세요',
} as const;

export function toIssueMessage(issue: TaxiDraftIssue): string {
  return issue.field === 'from' || issue.field === 'to' ? DETAIL_ISSUE_COPY[issue.field] : TAXI_REFUSAL_COPY[issue.reason];
}
