export const SCHEDULE_STATUSES = ['scheduled', 'tentative', 'rescheduled', 'cancelled', 'suspended'] as const;
export const SCHEDULE_FREQUENCIES = ['weekly', 'daily'] as const;
export const SCHEDULE_WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const;

export const SCHEDULE_FOLDS = ['past', 'more'] as const;
export const MIN_SCHEDULE_FOLDED_ROWS = 2;
export const SCHEDULE_KEPT_PAST_ROWS = 1;
export const SCHEDULE_KEPT_AHEAD_ROWS = 3;
