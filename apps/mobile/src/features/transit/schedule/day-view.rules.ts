import type { DaySchedule, ScheduleEntry, ScheduleNotice } from '../transit.types';

export type DayBody =
  | { kind: 'runs'; entries: ScheduleEntry[] }
  | { kind: 'timetable'; entries: ScheduleEntry[] }
  | { kind: 'noService'; label?: string }
  | { kind: 'empty' };

export interface DayView {
  body: DayBody;
  notices: ScheduleNotice[];
}

function toBody({ display, label, schedule }: DaySchedule): DayBody {
  if (display === 'noService') return { kind: 'noService', ...(label !== undefined && { label }) };
  if (display === 'schedule') return { kind: 'runs', entries: schedule };
  if (schedule.length > 0) return { kind: 'timetable', entries: schedule };
  return { kind: 'empty' };
}

export function entriesOf(body: DayBody): ScheduleEntry[] | undefined {
  return body.kind === 'runs' || body.kind === 'timetable' ? body.entries : undefined;
}

export function toDayView(day: DaySchedule | undefined): DayView {
  return day ? { body: toBody(day), notices: day.notices } : { body: { kind: 'empty' }, notices: [] };
}
