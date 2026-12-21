import { beforeEach, describe, expect, it, vi } from 'vitest';
import { queryClient } from '@skkuverse/shared';
import { openPendingSharedNoticeLink, pendingSharedNoticeLink, sharedNoticeLinkFailure } from './share-link.service';
import { noticeDetailQueryOptions } from '../notices.client';
import detail from '../__fixtures__/notice-detail.json';
import type { SharedNoticeFailure } from './share-link.rules';

type Answer = { status: number; body: unknown };

const http = vi.hoisted(() => ({ answers: new Map<string, Answer>(), down: false, requests: [] as string[] }));
const router = vi.hoisted(() => ({ push: vi.fn() }));
const track = vi.hoisted(() => vi.fn());

vi.mock('expo-router', () => ({ router }));
vi.mock('@/platform/analytics', () => ({ track }));
vi.mock('../../../../../../packages/shared/src/api/client', () => ({
  getApiClient: () => ({
    get: async (path: string) => {
      http.requests.push(path);
      if (http.down) throw Object.assign(new Error('Network Error'), { isAxiosError: true });
      const answer = http.answers.get(path);
      if (answer === undefined) throw new Error(`no answer set for ${path}`);
      if (answer.status !== 200) {
        throw Object.assign(new Error('Request failed'), {
          isAxiosError: true,
          response: { status: answer.status, data: answer.body },
        });
      }
      return { data: { meta: { lang: 'ko' }, data: answer.body } };
    },
  }),
}));

const CODE = 'Hb3kQ9xA';
const SHARE_PATH = `/v2/notices/share/${CODE}`;
const SHARED_DETAIL = { ...detail.data, shareUrl: `https://skkuverse.com/p/notices/${CODE}` };

let at = '/notices';
const here = () => at;

let failures: SharedNoticeFailure[] = [];
let unsubscribe: () => void = () => {};

async function settled(): Promise<void> {
  await vi.waitFor(() => {
    if (track.mock.calls.length === 0) throw new Error('still resolving');
  });
}

beforeEach(() => {
  queryClient.clear();
  http.answers.clear();
  http.down = false;
  http.requests = [];
  router.push.mockClear();
  track.mockClear();
  at = '/notices';
  unsubscribe();
  failures = [];
  unsubscribe = sharedNoticeLinkFailure.subscribe((failure) => failures.push(failure));
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
    callback();
    return 0;
  });
});

describe('openPendingSharedNoticeLink', () => {
  it('opens the notice a code names, from the cache the answer seeded, and logs the notice', async () => {
    http.answers.set(SHARE_PATH, { status: 200, body: SHARED_DETAIL });
    pendingSharedNoticeLink.set({ shareCode: CODE, src: 'kakao' });

    openPendingSharedNoticeLink(here);
    await settled();

    expect(http.requests).toEqual([SHARE_PATH]);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/notices/[sourceId]/[articleNo]',
      params: { sourceId: 'skku-notice02', articleNo: '140482' },
    });
    expect(queryClient.getQueryData(noticeDetailQueryOptions('skku-notice02', 140482).queryKey)).toMatchObject({
      sourceId: 'skku-notice02',
      articleNo: 140482,
      title: detail.data.title,
    });
    expect(track).toHaveBeenCalledWith('link_open', {
      kind: 'notice',
      via: 'deeplink',
      item_id: 'skku-notice02/140482',
      src: 'kakao',
    });
    expect(failures).toEqual([]);
  });

  it.each([
    ['an unknown or deleted code', 404, 'NOT_FOUND', 'notice not found'],
    ['a malformed code', 400, 'INVALID_PARAMS', 'code must be 8 characters from A-Z, a-z, 0-9, _ and -'],
  ])('says the notice is not there for %s, and stays on the notices tab', async (_case, status, code, message) => {
    http.answers.set(SHARE_PATH, { status, body: { error: { code, message } } });
    pendingSharedNoticeLink.set({ shareCode: CODE, src: undefined });

    openPendingSharedNoticeLink(here);
    await settled();

    expect(router.push).not.toHaveBeenCalled();
    expect(failures).toEqual(['not_found']);
    expect(track).toHaveBeenCalledWith('link_open', {
      kind: 'notice',
      via: 'deeplink',
      item_id: undefined,
      src: undefined,
    });
  });

  it('says the notice could not be opened when the server cannot be reached', async () => {
    http.down = true;
    pendingSharedNoticeLink.set({ shareCode: CODE, src: undefined });

    openPendingSharedNoticeLink(here);
    await settled();

    expect(router.push).not.toHaveBeenCalled();
    expect(failures).toEqual(['unavailable']);
    expect(track).toHaveBeenCalledWith('link_open', {
      kind: 'notice',
      via: 'deeplink',
      item_id: undefined,
      src: undefined,
    });
  });

  it('drops a link that resolves after the user left the notices tab', async () => {
    http.answers.set(SHARE_PATH, { status: 200, body: SHARED_DETAIL });
    pendingSharedNoticeLink.set({ shareCode: CODE, src: undefined });

    openPendingSharedNoticeLink(here);
    at = '/campus';
    await settled();

    expect(router.push).not.toHaveBeenCalled();
    expect(failures).toEqual([]);
  });

  it('says nothing about a failed link once the user left the notices tab', async () => {
    http.down = true;
    pendingSharedNoticeLink.set({ shareCode: CODE, src: undefined });

    openPendingSharedNoticeLink(here);
    at = '/campus';
    await settled();

    expect(failures).toEqual([]);
  });

  it('never puts the code into analytics', async () => {
    http.answers.set(SHARE_PATH, { status: 200, body: SHARED_DETAIL });
    pendingSharedNoticeLink.set({ shareCode: CODE, src: undefined });

    openPendingSharedNoticeLink(here);
    await settled();

    expect(JSON.stringify(track.mock.calls)).not.toContain(CODE);
  });

  it('does nothing when no link is waiting', () => {
    openPendingSharedNoticeLink(here);

    expect(http.requests).toEqual([]);
    expect(track).not.toHaveBeenCalled();
  });
});
