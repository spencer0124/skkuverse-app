import type { BRIEF_LANGUAGES } from './notice-brief.constants';
import type { NoticeAudience } from './notice-audience.types';
import type { NoticeRefContact, NoticeRefLink } from './notice-refs.types';
import type { NoticeScheduleItem } from './notice-schedule.types';

export type NoticeBriefLanguage = (typeof BRIEF_LANGUAGES)[number];

export interface NoticeBriefSource {
  boardName: string;
  postedAt: string;
  isEdited: boolean;
  url: string;
}

export interface NoticeBriefAnswer {
  /** WHY: the notice's language, not the reader's, so a screen reader speaks the bullets in it. */
  language: NoticeBriefLanguage | null;
  bullets: { text: string }[];
}

export interface NoticeBriefBody {
  markdown: string | null;
}

export interface NoticeBriefAttachment {
  name: string;
  url: string;
}

export type NoticeBriefImage =
  | { kind: 'body'; url: string; alt: string; hintWidth: number | null; hintHeight: number | null }
  | { kind: 'attachment'; name: string; url: string };

export interface NoticeBriefRefs {
  attachments: NoticeBriefAttachment[];
  links: NoticeRefLink[];
  phones: NoticeRefContact[];
  emails: NoticeRefContact[];
}

export interface NoticeBrief {
  id: string;
  title: string;
  source: NoticeBriefSource;
  answer: NoticeBriefAnswer | null;
  audience: NoticeAudience | null;
  body: NoticeBriefBody;
  /** WHY: drawn inline; an attachment among them is still listed in `refs.attachments`, a body image still in the body. */
  images: NoticeBriefImage[];
  schedule: NoticeScheduleItem[] | null;
  refs: NoticeBriefRefs;
}

export type NoticeBriefPart = 'audience' | 'schedule' | 'bullets' | 'refs' | 'body';

export interface NoticeBriefPartSlot {
  part: NoticeBriefPart;
  hasDividerBefore: boolean;
}
