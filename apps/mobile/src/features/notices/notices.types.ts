/** CONTRACT(skkuverse-server): skkuverse-server/docs/reference/notices-api.md */
import type { NoticeAudience } from './notice-audience.types';
import type { NoticeBriefAnswer } from './notice-brief.types';
import type { NoticeRefs } from './notice-refs.types';
import type { NoticeScheduleItem } from './notice-schedule.types';

export interface NoticeSource {
  id: string;
  name: string;
  campus: string | null;
  category: string | null;
  hasCategory: boolean;
  hasAuthor: boolean;
}

export interface NoticeImage {
  url: string;
  /** WHY: the notice's page, which the file proxy sends as the Referer to a host that blocks hotlinks. */
  referer: string;
}

export interface NoticeListItem {
  sourceId: string;
  articleNo: number;
  title: string;
  /** WHY: the title without its board brackets, dates and translation; null when the server stored none, and on a bookmark. */
  listTitle: string | null;
  department: string | null;
  date: string;
  views: number;
  /** WHY: null when the body has no image, and on a bookmark, which stores none. */
  image: NoticeImage | null;
}

export interface NoticePage {
  notices: NoticeListItem[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface NoticeAttachment {
  name: string;
  url: string;
}

/** WHY: only keys whose copy is also bundled as an old-server fallback; the server ships copy for new keys. */
export type ExcludeReasonKey =
  | 'loginRequired'
  | 'noWebsite'
  | 'externalSystem'
  | 'accessRestricted'
  | 'temporarilyUnavailable';

export interface TabSource {
  id: string;
  name: string;
  campus: string | null;
  college: string | null;
  noticeAvailable: boolean;
  /** WHY: a plain string, not ExcludeReasonKey: the server may add keys this build does not know. */
  excludeReason: string | null;
  /** WHY: null from servers older than the field. */
  excludeReasonText: string | null;
}

export interface PickerTabConfig {
  sources: TabSource[];
  maxSelection: number;
  defaultIds: string[];
  campusDefaultIds: { hssc: string[]; nsc: string[] };
}

export interface FixedTabConfig {
  sourceId: string;
  name: string;
  campus: string;
}

export interface NoticeTab {
  key: string;
  label: string;
  tabMode: 'picker' | 'fixed';
  picker?: PickerTabConfig;
  fixed?: FixedTabConfig;
}

export interface NoticeTabsConfig {
  schemaVersion: number;
  tabs: NoticeTab[];
}

/** WHY: `date` keeps the board's own format, so it may carry a time. */
export interface NoticeCopy {
  sourceId: string;
  articleNo: number;
  sourceName: string;
  date: string;
  sourceUrl: string;
}

export interface NoticeDetail {
  sourceId: string;
  articleNo: number;
  title: string;
  department: string | null;
  date: string;
  sourceUrl: string;
  isEdited: boolean;
  contentMarkdown: string | null;
  attachments: NoticeAttachment[];
  schedule: NoticeScheduleItem[] | null;
  brief: NoticeBriefAnswer | null;
  audience: NoticeAudience | null;
  refs: NoticeRefs | null;
  alsoPostedOn: NoticeCopy[];
  shareUrl: string | null;
}
