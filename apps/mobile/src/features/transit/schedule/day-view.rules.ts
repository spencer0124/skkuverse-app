import type { DaySchedule, ScheduleEntry, ScheduleNotice } from '../transit.types';

export type DayBody =
  | { kind: 'runs'; entries: ScheduleEntry[]; isRunning: boolean }
  | { kind: 'noService'; label?: string }
  | { kind: 'empty' };

export interface DayView {
  body: DayBody;
  notices: ScheduleNotice[];
}

function toBody({ display, label, schedule }: DaySchedule): DayBody {
  if (display === 'noService') return { kind: 'noService', ...(label !== undefined && { label }) };
  if (display === 'schedule' || schedule.length > 0) return { kind: 'runs', entries: schedule, isRunning: display === 'schedule' };
  return { kind: 'empty' };
}

export function toDayView(day: DaySchedule | undefined): DayView {
  return day ? { body: toBody(day), notices: day.notices } : { body: { kind: 'empty' }, notices: [] };
}
