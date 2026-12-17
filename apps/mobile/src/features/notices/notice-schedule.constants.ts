// CONTRACT(skkuverse-server): skkuverse-server/src/notices/notices.constants.ts, mirrored by hand: a value this build lacks fails the parse, and the screen shows no timeline.
export const SCHEDULE_STATUSES = ['scheduled', 'tentative', 'rescheduled', 'cancelled', 'suspended'] as const;
export const SCHEDULE_FREQUENCIES = ['weekly', 'daily'] as const;
export const SCHEDULE_WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const;

export const SCHEDULE_FOLDS = ['past', 'more'] as const;
/** WHY: a fold that would hide one row shows it instead, so a single row never sits behind a tap. */
export const MIN_SCHEDULE_FOLDED_ROWS = 2;
export const SCHEDULE_KEPT_PAST_ROWS = 1;
export const SCHEDULE_KEPT_AHEAD_ROWS = 3;
