import type { NoticeDetail } from './notices.types';

const NOTICE_LINK_PREFIX = 'https://skkuverse.com/p/notices/';
const SHARE_CODE_RE = /^[A-Za-z0-9_-]+$/;

export interface NoticeShare {
  itemId: string;
  content: { url: string; message: string } | { message: string };
}

export function isNoticeShareUrl(url: string): boolean {
  return url.startsWith(NOTICE_LINK_PREFIX) && SHARE_CODE_RE.test(url.slice(NOTICE_LINK_PREFIX.length));
}

export function toNoticeShare(
  notice: Pick<NoticeDetail, 'sourceId' | 'articleNo' | 'title' | 'shareUrl'>,
  os: 'ios' | 'android',
): NoticeShare {
  const url = notice.shareUrl ?? `${NOTICE_LINK_PREFIX}${notice.sourceId}/${notice.articleNo}`;
  return {
    itemId: `${notice.sourceId}/${notice.articleNo}`,
    // QUIRK(ios): the share sheet appends `url` to a Messages text itself, so `message` carries only the title.
    // QUIRK(android): ACTION_SEND ignores `url`, so the URL goes inside `message`.
    content: os === 'ios' ? { url, message: notice.title } : { message: `${notice.title}\n${url}` },
  };
}
