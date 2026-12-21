import { describe, expect, it } from 'vitest';
import {
  decideStopDotTone,
  decodeNoteLineBreaks,
  hasCrowdingData,
  hasTrafficEstimate,
  type DecideStopDotToneInputs,
} from './schedule.rules';
import type { ScheduleEntry, SequenceStop } from '../transit.types';

const dot = (overrides: Partial<DecideStopDotToneInputs>) =>
  decideStopDotTone({ layout: 'v1', isToday: true, isNext: false, past: false, hollow: false, ...overrides });

describe('decideStopDotTone: the v1 timetable', () => {
  it("today, a past stop greys, the next run's stops take the accent, and the rest are upcoming", () => {
    expect(dot({ past: true })).toBe('past');
    expect(dot({ isNext: true })).toBe('next');
    expect(dot({ isNext: true, hollow: true })).toBe('next');
    expect(dot({})).toBe('upcoming');
  });

  it('another day dims every dot, whatever the run', () => {
    expect(dot({ isToday: false })).toBe('otherDay');
    expect(dot({ isToday: false, isNext: true })).toBe('otherDay');
    expect(dot({ isToday: false, past: true, hollow: true })).toBe('otherDay');
  });
});

describe('decideStopDotTone: the sectioned timetable', () => {
  const sectioned = (overrides: Partial<DecideStopDotToneInputs>) => dot({ layout: 'sectioned', ...overrides });

  it("a past stop greys, and only the next run's boarding dots take the accent", () => {
    expect(sectioned({ past: true })).toBe('past');
    expect(sectioned({ past: true, isNext: true })).toBe('past');
    expect(sectioned({ isNext: true })).toBe('next');
    expect(sectioned({ isNext: true, hollow: true })).toBe('upcoming');
    expect(sectioned({})).toBe('upcoming');
  });

  it('another day keeps its dots upcoming rather than dimmed', () => {
    expect(sectioned({ isToday: false })).toBe('upcoming');
  });
});

describe('hasTrafficEstimate', () => {
  const run = (patch: Partial<ScheduleEntry>): ScheduleEntry => ({
    index: 1,
    time: '07:40',
    routeType: 'up',
    busCount: 1,
    crowding: 'unknown',
    ...patch,
  });
  const stop = (timing: SequenceStop['timing']): SequenceStop => ({ label: 'Yangjae', action: 'alight', timing });
  const eta = { source: 'predicted', updatedAt: '2026-10-19T07:00:00.000Z' } as const;

  it('marks an estimated stop of a run that carries a traffic estimate', () => {
    expect(hasTrafficEstimate(run({ eta }), stop('estimated'), '07:45')).toBe(true);
  });

  it("leaves an estimated stop of a run with no traffic estimate showing the timetable's own time", () => {
    expect(hasTrafficEstimate(run({}), stop('estimated'), '07:45')).toBe(false);
  });

  it('leaves a scheduled stop unmarked, whatever the run carries', () => {
    expect(hasTrafficEstimate(run({ eta }), stop('scheduled'), '07:45')).toBe(false);
  });

  it('has nothing to mark on a stop with no time', () => {
    expect(hasTrafficEstimate(run({ eta }), stop('estimated'), null)).toBe(false);
  });
});

describe('hasCrowdingData', () => {
  const run = (crowding: ScheduleEntry['crowding']): ScheduleEntry => ({
    index: 1,
    time: '07:40',
    routeType: 'up',
    busCount: 1,
    crowding,
  });

  it('is off while every run reads as unknown', () => {
    expect(hasCrowdingData([run('unknown'), run('unknown')])).toBe(false);
    expect(hasCrowdingData([])).toBe(false);
  });

  it('turns on once any run has a crowding level', () => {
    expect(hasCrowdingData([run('unknown'), run('crowded')])).toBe(true);
  });
});

describe('decodeNoteLineBreaks', () => {
  it('turns a literal backslash-n in a note into a line break', () => {
    expect(decodeNoteLineBreaks('Skips Seoul Station\\nBoards at gate 2')).toBe('Skips Seoul Station\nBoards at gate 2');
  });

  it('turns every literal backslash-n, not only the first', () => {
    expect(decodeNoteLineBreaks('a\\nb\\nc')).toBe('a\nb\nc');
  });

  it('leaves a note that already holds a real line break as it is', () => {
    expect(decodeNoteLineBreaks('a\nb')).toBe('a\nb');
  });

  it('has nothing to decode in a missing note', () => {
    expect(decodeNoteLineBreaks(undefined)).toBeUndefined();
    expect(decodeNoteLineBreaks(null)).toBeUndefined();
  });
});
