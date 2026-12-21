import { KST_OFFSET_MS } from '@skkuverse/shared';
import { isSmallImage, toMarkdownImages, type MarkdownImage } from './markdown-image.rules';
import { formatDisplayDate, startOfLocalDay } from './notice-date.rules';
import type {
  NoticeBrief,
  NoticeBriefBoard,
  NoticeBriefBody,
  NoticeBriefPart,
  NoticeBriefPartSlot,
} from './notice-brief.types';
import type { NoticeDetail } from './notices.types';

const KST_DATE_LENGTH = 10;

function toKstDate(ms: number): string {
  return new Date(startOfLocalDay(new Date(ms)) + KST_OFFSET_MS).toISOString().slice(0, KST_DATE_LENGTH);
}

function toPostedKstDate(postedAt: string): string | null {
  const ms = Date.parse(postedAt);
  return Number.isNaN(ms) ? null : toKstDate(ms);
}

function toMonthDay(kstDate: string): { month: number; day: number } {
  const [, month, day] = kstDate.split('-').map(Number);
  return { month, day };
}

export function toPostedMonthDay(postedAt: string): { month: number; day: number } | null {
  const date = toPostedKstDate(postedAt);
  return date === null ? null : toMonthDay(date);
}

export type PostedDateLabel =
  | { kind: 'thisYear'; month: number; day: number }
  | { kind: 'otherYear'; label: string };

export function toPostedDateLabel(postedAt: string, now: Date): PostedDateLabel | null {
  const date = toPostedKstDate(postedAt);
  if (date === null) return null;
  const isThisYear = date.slice(0, 4) === toKstDate(now.getTime()).slice(0, 4);
  return isThisYear ? { kind: 'thisYear', ...toMonthDay(date) } : { kind: 'otherYear', label: formatDisplayDate(date) };
}

export function hasNoticeBriefRefs(brief: NoticeBrief): boolean {
  const { refs } = brief;
  return (
    refs.attachments.length > 0 ||
    refs.links.length > 0 ||
    refs.phones.length > 0 ||
    refs.emails.length > 0
  );
}

export function hasAttachmentNote(brief: NoticeBrief): boolean {
  return brief.answer === null && brief.refs.attachments.length > 0;
}

function hasBulletsPart(brief: NoticeBrief): boolean {
  return brief.answer !== null || hasAttachmentNote(brief);
}

export function hasViewAllUnderBullets(brief: NoticeBrief, hasFullBody: boolean): boolean {
  return hasFullBody && hasBulletsPart(brief);
}

function hasBodyPart(brief: NoticeBrief, hasFullBody: boolean): boolean {
  return !hasBulletsPart(brief) && (brief.images.length > 0 || hasFullBody);
}

function isJoinedToAudienceAbove(part: NoticeBriefPart, partAbove: NoticeBriefPart | undefined): boolean {
  return part === 'schedule' && partAbove === 'audience';
}

export function toNoticeBriefParts(brief: NoticeBrief, hasFullBody: boolean): NoticeBriefPartSlot[] {
  const shown: Record<NoticeBriefPart, boolean> = {
    audience: brief.audience !== null,
    schedule: brief.schedule !== null && brief.schedule.length > 0,
    bullets: hasBulletsPart(brief),
    refs: hasNoticeBriefRefs(brief),
    body: hasBodyPart(brief, hasFullBody),
  };
  const order: NoticeBriefPart[] = ['audience', 'schedule', 'bullets', 'refs', 'body'];
  const parts = order.filter((part) => shown[part]);
  return parts.map((part, index) => ({
    part,
    hasDividerBefore: index > 0 && !isJoinedToAudienceAbove(part, parts[index - 1]),
  }));
}

export function toFullBodyMarkdown(body: NoticeBriefBody): string | null {
  return body.markdown !== null && body.markdown.trim().length > 0 ? body.markdown : null;
}

export interface ToNoticeBriefInputs {
  notice: NoticeDetail;
  boardName: string | null;
}

function toAnswer(brief: NoticeDetail['brief']): NoticeBrief['answer'] {
  return brief !== null && brief.bullets.length > 0 ? brief : null;
}

export function toNoticeBriefImages(notice: Pick<NoticeDetail, 'contentMarkdown'>): MarkdownImage[] {
  const seenUrls = new Set<string>();
  return toMarkdownImages(notice.contentMarkdown ?? '').filter((image) => {
    if (isSmallImage(image)) return false;
    const url = image.url.trim();
    if (seenUrls.has(url)) return false;
    seenUrls.add(url);
    return true;
  });
}

export function toAlsoPostedOnBoards({ alsoPostedOn }: Pick<NoticeDetail, 'alsoPostedOn'>): NoticeBriefBoard[] {
  return alsoPostedOn.map((copy) => ({
    boardName: copy.sourceName,
    postedAt: copy.rawPostedAt.slice(0, 10),
    url: copy.sourceUrl,
  }));
}

export function toNoticeBriefBoards({ source, alsoPostedOn }: Pick<NoticeBrief, 'source' | 'alsoPostedOn'>): NoticeBriefBoard[] {
  return [source, ...alsoPostedOn];
}

export function toNoticeBrief({ notice, boardName }: ToNoticeBriefInputs): NoticeBrief {
  return {
    id: `${notice.sourceId}-${notice.articleNo}`,
    title: notice.title,
    source: {
      boardName: boardName ?? notice.department ?? '',
      postedAt: notice.date,
      isEdited: notice.isEdited,
      url: notice.sourceUrl,
    },
    alsoPostedOn: toAlsoPostedOnBoards(notice),
    answer: toAnswer(notice.brief),
    audience: notice.audience,
    body: { markdown: notice.contentMarkdown },
    images: toNoticeBriefImages(notice),
    schedule: notice.schedule,
    refs: {
      attachments: notice.attachments.map(({ name, url }) => ({ name, url })),
      links: notice.refs?.links ?? [],
      phones: notice.refs?.phones ?? [],
      emails: notice.refs?.emails ?? [],
    },
  };
}
