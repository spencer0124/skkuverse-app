export const TAXI_PLACE_GROUP_LABELS = {
  hssc: '인사캠',
  nsc: '자과캠',
  'hyehwa-station': '혜화역',
  'skku-station': '성균관대역',
  other: '기타',
} as const;

export const MAX_PARTICIPANTS = 4;
export const PLACE_DETAIL_MAX = 40;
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

export const TAXI_STATUS_LABELS = {
  recruiting: '모집중',
  complete: '모집 완료',
  past: '지난 모집',
} as const;
