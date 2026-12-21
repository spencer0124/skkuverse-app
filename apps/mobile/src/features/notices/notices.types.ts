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
  referer: string;
}

export interface NoticeListItem {
  sourceId: string;
  articleNo: number;
  title: string;
  listTitle: string | null;
  department: string | null;
  date: string;
  views: number;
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
  excludeReason: string | null;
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

type DateOrDateTimeText = string;

export interface NoticeCopy {
  sourceId: string;
  articleNo: number;
  sourceName: string;
  date: DateOrDateTimeText;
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
