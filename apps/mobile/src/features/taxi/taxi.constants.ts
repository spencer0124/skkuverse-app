export const TAXI_ROUTES = ['hssc_to_nsc', 'nsc_to_hssc'] as const;

export const TAXI_ROUTE_LABELS = {
  hssc_to_nsc: '인사캠 → 자과캠',
  nsc_to_hssc: '자과캠 → 인사캠',
} as const satisfies Record<(typeof TAXI_ROUTES)[number], string>;

export const TAXI_ROUTE_DEPARTURE = {
  hssc_to_nsc: 'hssc',
  nsc_to_hssc: 'nsc',
} as const satisfies Record<(typeof TAXI_ROUTES)[number], 'hssc' | 'nsc'>;

export const MAX_PARTICIPANTS = 4;
export const PLACE_TEXT_MAX = 40;
export const NOTE_MAX = 100;
export const COMMENT_MAX = 300;
export const REPORT_NOTE_MAX = 100;

export const TIME_STEP_MS = 600_000;
export const BOOKING_WINDOW_DAYS = 7;

export const PAST_PAGE_SIZE = 20;
export const HISTORY_PAGE_SIZE = 20;

export const TAXI_REPORT_REASONS = ['abuse', 'spam', 'privacy', 'other'] as const;

export const TAXI_REPORT_REASON_LABELS = {
  abuse: '욕설·비하',
  spam: '스팸·광고',
  privacy: '개인정보 노출',
  other: '기타',
} as const satisfies Record<(typeof TAXI_REPORT_REASONS)[number], string>;

export const TAXI_PUSH_TYPES_TO_COMMENTS = [
  'taxi_comment',
  'taxi_join',
  'taxi_leave',
  'taxi_departure',
  'taxi_participant_removed',
] as const;

export const TAXI_PUSH_TYPES_TO_BOARD = ['taxi_removed', 'taxi_post_deleted'] as const;

export const TAXI_STATUS_LABELS = {
  recruiting: '모집중',
  complete: '모집 완료',
  past: '지난 팟',
} as const;
