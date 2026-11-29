export interface NoticeRefLinkPreview {
  title: string;
  siteName: string | null;
}

export interface NoticeRefLink {
  /** WHY: as found in the notice, so it can lack a scheme, as `www.example.com` does. */
  url: string;
  domain: string;
  preview: NoticeRefLinkPreview | null;
}

/** WHY: an object, not a bare string, so the server can add a field to a contact without a new shape. */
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
