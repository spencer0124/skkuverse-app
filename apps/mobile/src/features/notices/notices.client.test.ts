import { describe, expect, it } from 'vitest';
import {
  multiSourceNoticeListQueryOptions,
  noticeDetailQueryOptions,
  noticeListQueryOptions,
  noticeTabsQueryOptions,
} from './notices.client';

describe('notice query keys', () => {
  it('keys a source list by source and query', () => {
    const all = noticeListQueryOptions({ sourceId: 'skku-notice02' }).queryKey;
    const searched = noticeListQueryOptions({ sourceId: 'cse', q: '장학' }).queryKey;

    expect(all).toStrictEqual(['notices', 'source', 'skku-notice02', { q: '' }]);
    expect(searched).toStrictEqual(['notices', 'source', 'cse', { q: '장학' }]);
  });

  it('keys a multi-source list by its sorted sources', () => {
    const key = multiSourceNoticeListQueryOptions({ sourceIds: ['b', 'a'] }).queryKey;

    expect(key).toStrictEqual(['notices', 'multi', 'a,b', { q: '' }]);
  });

  it('keys a detail by source and article', () => {
    const key = noticeDetailQueryOptions('cse', 5847).queryKey;

    expect(key).toStrictEqual(['notices', 'detail', 'cse', 5847]);
  });

  it('keys the tabs once', () => {
    const key = noticeTabsQueryOptions().queryKey;

    expect(key).toStrictEqual(['notices', 'tabs']);
  });

  it('keeps the tabs no longer than the server max-age of 3600 seconds', () => {
    const { staleTime } = noticeTabsQueryOptions();

    expect(staleTime).toBe(3600 * 1000);
  });
});
