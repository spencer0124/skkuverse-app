import type { MarkdownLinkAction } from './markdown-link.rules';
import type { NoticeContact, NoticeContactSpan, NoticeRefContact, NoticeTextSegment } from './notice-refs.types';

const MIN_DIGITS_FOR_LOOSE_MATCH = 7;
const MAX_SEPARATORS_BETWEEN_DIGITS = 3;
const PHONE_SEPARATOR = `[-\\u2010-\\u2015\\u2212\\uFF0D.()\\s]{0,${MAX_SEPARATORS_BETWEEN_DIGITS}}`;
const DIGIT = /\d/;
const EMAIL_LOCAL_CHAR = /[A-Za-z0-9._%+-]/;
const EMAIL_DOMAIN_CHAR = /[A-Za-z0-9-]/;

interface RefContacts {
  phones: NoticeRefContact[];
  emails: NoticeRefContact[];
}

export function toNoticeContacts(refs: RefContacts): NoticeContact[] {
  return [
    ...refs.phones.map(({ value }): NoticeContact => ({ kind: 'phone', value })),
    ...refs.emails.map(({ value }): NoticeContact => ({ kind: 'email', value })),
  ];
}

function toDigits(value: string): string {
  return value.replace(/\D/g, '');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toSpans(text: string, pattern: RegExp, contact: NoticeContact): NoticeContactSpan[] {
  return [...text.matchAll(pattern)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
    contact,
  }));
}

function isPhoneBounded(text: string, { start, end }: NoticeContactSpan): boolean {
  return !DIGIT.test(text.charAt(start - 1)) && !DIGIT.test(text.charAt(end));
}

function isEmailBounded(text: string, { start, end }: NoticeContactSpan): boolean {
  const after = text.charAt(end);
  const continuesDomain = after === '.' && EMAIL_DOMAIN_CHAR.test(text.charAt(end + 1));
  return !EMAIL_LOCAL_CHAR.test(text.charAt(start - 1)) && !EMAIL_DOMAIN_CHAR.test(after) && !continuesDomain;
}

interface SpanMatch {
  span: NoticeContactSpan;
  isExact: boolean;
}

interface RankedSpanMatch extends SpanMatch {
  contactIndex: number;
}

function toMatches(spans: NoticeContactSpan[], isExact: boolean): SpanMatch[] {
  return spans.map((span) => ({ span, isExact }));
}

function toPhoneMatches(text: string, contact: NoticeContact): SpanMatch[] {
  const value = contact.value.trim();
  if (value === '') return [];
  const exact = toSpans(text, new RegExp(escapeRegExp(value), 'g'), contact);
  const digits = toDigits(value);
  const loose =
    digits.length >= MIN_DIGITS_FOR_LOOSE_MATCH
      ? toSpans(text, new RegExp(digits.split('').join(PHONE_SEPARATOR), 'g'), contact)
      : [];
  return [...toMatches(exact, true), ...toMatches(loose, false)].filter(({ span }) => isPhoneBounded(text, span));
}

function toEmailMatches(text: string, contact: NoticeContact): SpanMatch[] {
  const value = contact.value.trim();
  if (value === '') return [];
  const spans = toSpans(text, new RegExp(escapeRegExp(value), 'gi'), contact).filter((span) => isEmailBounded(text, span));
  return toMatches(spans, true);
}

function toSpanLength({ start, end }: NoticeContactSpan): number {
  return end - start;
}

function compareByPrecedence(a: RankedSpanMatch, b: RankedSpanMatch): number {
  return (
    a.span.start - b.span.start ||
    toSpanLength(b.span) - toSpanLength(a.span) ||
    Number(b.isExact) - Number(a.isExact) ||
    a.contactIndex - b.contactIndex
  );
}

export function toContactSpans(text: string, contacts: NoticeContact[]): NoticeContactSpan[] {
  const candidates = contacts
    .flatMap((contact, contactIndex) =>
      (contact.kind === 'phone' ? toPhoneMatches(text, contact) : toEmailMatches(text, contact)).map(
        (match): RankedSpanMatch => ({ ...match, contactIndex }),
      ),
    )
    .sort(compareByPrecedence);
  const spans: NoticeContactSpan[] = [];
  let cursor = 0;
  for (const { span } of candidates) {
    if (span.start < cursor) continue;
    spans.push(span);
    cursor = span.end;
  }
  return spans;
}

export function toTextSegments(text: string, contacts: NoticeContact[]): NoticeTextSegment[] {
  const segments: NoticeTextSegment[] = [];
  let cursor = 0;
  for (const { start, end, contact } of toContactSpans(text, contacts)) {
    if (start > cursor) segments.push({ kind: 'text', text: text.slice(cursor, start) });
    segments.push({ kind: 'contact', text: text.slice(start, end), contact });
    cursor = end;
  }
  if (cursor < text.length) segments.push({ kind: 'text', text: text.slice(cursor) });
  return segments;
}

function toContactKey({ kind, value }: NoticeContact): string {
  return `${kind}:${value}`;
}

export function toLinkContact(action: MarkdownLinkAction, contacts: NoticeContact[]): NoticeContact | null {
  if (action.kind !== 'copy') return null;
  if (action.contact === 'mailto') {
    const address = action.value.split('?')[0].trim().toLowerCase();
    return contacts.find((c) => c.kind === 'email' && c.value.trim().toLowerCase() === address) ?? null;
  }
  if (action.contact === 'tel') {
    const digits = toDigits(action.value);
    return contacts.find((c) => c.kind === 'phone' && digits !== '' && toDigits(c.value) === digits) ?? null;
  }
  return null;
}

export function isMobileNumber(value: string): boolean {
  const digits = toDigits(value);
  return digits.startsWith('010') || (value.trim().startsWith('+') && digits.startsWith('8210'));
}

export function toListedRefs<T extends RefContacts>(refs: T, bodyMarkdown: string | null): T {
  const found = new Set(
    toContactSpans(bodyMarkdown ?? '', toNoticeContacts(refs)).map(({ contact }) => toContactKey(contact)),
  );
  const isListed = (kind: NoticeContact['kind']) => (ref: NoticeRefContact) =>
    !found.has(toContactKey({ kind, value: ref.value })) && !(kind === 'phone' && isMobileNumber(ref.value));
  return {
    ...refs,
    phones: refs.phones.filter(isListed('phone')),
    emails: refs.emails.filter(isListed('email')),
  };
}
