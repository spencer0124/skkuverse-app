export const NotificationChannelId = {
  ACADEMIC: 'notice_academic',
  SCHOLARSHIP: 'notice_scholarship',
  CAREER: 'notice_career',
  GENERAL: 'notice_general',
  DEPARTMENT: 'notice_department',
  ESSENTIAL: 'notice_essential',
  SERVICES: 'notice_services',
  MINIAPP: 'miniapp_v2',
  TAXI_COMMENT: 'taxi_comment',
  TAXI_ACTIVITY: 'taxi_activity',
  TAXI_DEPARTURE: 'taxi_departure',
} as const;

export const CATEGORY_CHANNELS: ReadonlyMap<string, string> = new Map([
  ['academic', NotificationChannelId.ACADEMIC],
  ['학사', NotificationChannelId.ACADEMIC],
  ['학사안내', NotificationChannelId.ACADEMIC],
  ['수강신청', NotificationChannelId.ACADEMIC],
  ['수강신청공지', NotificationChannelId.ACADEMIC],
  ['학부', NotificationChannelId.ACADEMIC],
  ['대학원', NotificationChannelId.ACADEMIC],
  ['논문', NotificationChannelId.ACADEMIC],
  ['입학', NotificationChannelId.ACADEMIC],
  ['Academics', NotificationChannelId.ACADEMIC],
  ['scholarship', NotificationChannelId.SCHOLARSHIP],
  ['장학', NotificationChannelId.SCHOLARSHIP],
  ['Scholarship', NotificationChannelId.SCHOLARSHIP],
  ['career', NotificationChannelId.CAREER],
  ['recruitment', NotificationChannelId.CAREER],
  ['채용/모집', NotificationChannelId.CAREER],
  ['취업', NotificationChannelId.CAREER],
  ['모집', NotificationChannelId.CAREER],
  ['essential', NotificationChannelId.ESSENTIAL],
  ['services', NotificationChannelId.SERVICES],
]);

const TAXI_CHANNELS: ReadonlyMap<string, string> = new Map([
  ['taxi_comment', NotificationChannelId.TAXI_COMMENT],
  ['taxi_join', NotificationChannelId.TAXI_ACTIVITY],
  ['taxi_leave', NotificationChannelId.TAXI_ACTIVITY],
  ['taxi_removed', NotificationChannelId.TAXI_ACTIVITY],
  ['taxi_participant_removed', NotificationChannelId.TAXI_ACTIVITY],
  ['taxi_post_deleted', NotificationChannelId.TAXI_ACTIVITY],
  ['taxi_departure', NotificationChannelId.TAXI_DEPARTURE],
]);

export function resolveNotificationChannel(
  data: Record<string, unknown> | undefined,
): string | null {
  if (data?.type === 'announcement') return null;
  if (data?.type === 'miniapp') return NotificationChannelId.MINIAPP;
  const taxiChannel = typeof data?.type === 'string' ? TAXI_CHANNELS.get(data.type) : undefined;
  if (taxiChannel) return taxiChannel;
  return mapCategoryToChannel(
    typeof data?.category === 'string' ? data.category : undefined,
  );
}

export function mapCategoryToChannel(category?: string): string {
  if (category === undefined) return NotificationChannelId.GENERAL;
  return CATEGORY_CHANNELS.get(category) ?? NotificationChannelId.GENERAL;
}
