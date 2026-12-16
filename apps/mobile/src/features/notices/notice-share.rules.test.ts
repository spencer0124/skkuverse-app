/**
 * What the notice detail's share button hands the share sheet and logs, read through the real
 * parser: the notice's own share link when the detail carries one on skkuverse.com, the article
 * link otherwise. The log names the notice by `<sourceId>/<articleNo>`, never by its code.
 */
import { describe, expect, it } from 'vitest';
import { parseOrThrow } from '@skkuverse/shared';
import detail from './__fixtures__/notice-detail.json';
import { noticeDetailSchema } from './notices.schema';
import { toNoticeShare } from './notice-share.rules';

const CODE = 'o8k9MPSd';
const SHARE_URL = `https://skkuverse.com/p/notices/${CODE}`;
const ARTICLE_URL = `https://skkuverse.com/p/notices/${detail.data.sourceId}/${detail.data.articleNo}`;
const ITEM_ID = `${detail.data.sourceId}/${detail.data.articleNo}`;
const TITLE = detail.data.title;

const noticeFrom = (wire: object) => parseOrThrow(noticeDetailSchema, wire, 'notices.detail');
const withShareUrl = (shareUrl: unknown) => noticeFrom({ ...detail.data, shareUrl });

const cases = [
  { name: 'its own share link', notice: withShareUrl(SHARE_URL), url: SHARE_URL },
  { name: 'no share link', notice: noticeFrom(detail.data), url: ARTICLE_URL },
  { name: 'a null share link', notice: withShareUrl(null), url: ARTICLE_URL },
  { name: 'a share link that is not a string', notice: withShareUrl(42), url: ARTICLE_URL },
  { name: 'a link on another host', notice: withShareUrl(`https://skkuverse.example/p/notices/${CODE}`), url: ARTICLE_URL },
  { name: 'a link on a subdomain', notice: withShareUrl(`https://www.skkuverse.com/p/notices/${CODE}`), url: ARTICLE_URL },
  { name: 'a host that only starts with skkuverse.com', notice: withShareUrl(`https://skkuverse.com.example/p/notices/${CODE}`), url: ARTICLE_URL },
  { name: 'an http link', notice: withShareUrl(`http://skkuverse.com/p/notices/${CODE}`), url: ARTICLE_URL },
  { name: 'a link with an extra path segment', notice: withShareUrl(`${SHARE_URL}/extra`), url: ARTICLE_URL },
  { name: 'a link with no code', notice: withShareUrl('https://skkuverse.com/p/notices/'), url: ARTICLE_URL },
  { name: 'a link with a query string', notice: withShareUrl(`${SHARE_URL}?src=share`), url: ARTICLE_URL },
  { name: 'a link with a fragment', notice: withShareUrl(`${SHARE_URL}#top`), url: ARTICLE_URL },
];

describe('toNoticeShare', () => {
  it.each(cases)('on iOS, shares $url for a detail with $name, logged as the notice', ({ notice, url }) => {
    // Act
    const share = toNoticeShare(notice, 'ios');

    // Assert
    expect(share).toEqual({ itemId: ITEM_ID, content: { url, message: TITLE } });
  });

  it.each(cases)('on Android, shares $url inside the text for a detail with $name, logged as the notice', ({ notice, url }) => {
    // Act
    const share = toNoticeShare(notice, 'android');

    // Assert
    expect(share).toEqual({ itemId: ITEM_ID, content: { message: `${TITLE}\n${url}` } });
  });
});
