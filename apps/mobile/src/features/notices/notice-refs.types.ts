export interface NoticeRefLinkPreview {
  title: string;
  siteName: string | null;
}

export interface NoticeRefLink {
  rawUrl: string;
  domain: string;
  preview: NoticeRefLinkPreview | null;
}

export interface NoticeRefContact {
  value: string;
}

export interface NoticeRefs {
  links: NoticeRefLink[];
  phones: NoticeRefContact[];
  emails: NoticeRefContact[];
}

export interface NoticeContact {
  kind: 'phone' | 'email';
  value: string;
}

export type NoticeContactChoice = 'reach' | 'copy';

export interface NoticeContactSpan {
  start: number;
  end: number;
  contact: NoticeContact;
}

export type NoticeTextSegment =
  | { kind: 'text'; text: string }
  | { kind: 'contact'; text: string; contact: NoticeContact };
