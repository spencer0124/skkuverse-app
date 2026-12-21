import type { NoticeRefLink, NoticeRefs } from './notice-refs.types';

export function hasNoticeRefs(refs: NoticeRefs): boolean {
  return refs.links.length > 0 || refs.phones.length > 0 || refs.emails.length > 0;
}

export function toLinkHref(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export function toTelHref(value: string): string {
  return `tel:${value.trim().startsWith('+') ? '+' : ''}${value.replace(/\D/g, '')}`;
}

export function toMailtoHref(value: string): string {
  return `mailto:${value.trim()}`;
}

export function toLinkRowTitle(link: NoticeRefLink): string {
  return link.preview?.title ?? link.domain;
}

export function toLinkRowSubtitle(link: NoticeRefLink): string | null {
  return link.preview === null ? null : (link.preview.siteName ?? link.domain);
}
