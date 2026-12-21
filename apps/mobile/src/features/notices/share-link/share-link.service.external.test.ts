import { beforeEach, describe, expect, it, vi } from 'vitest';
import { externalNoticeLinkQueue as pendingExternalNoticeLink } from '../notices.store';
import { openPendingExternalNoticeLink } from './share-link.service';

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('expo-router', () => ({ router }));
vi.mock('@/platform/dev-log', () => ({ devLog: vi.fn() }));
vi.mock('@/platform/analytics', () => ({ track: vi.fn() }));

let frames: (() => void)[] = [];
let at = '/map';
const here = () => at;

beforeEach(() => {
  router.push.mockClear();
  frames = [];
  at = '/map';
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
    frames.push(callback);
    return frames.length;
  });
});

describe('openPendingExternalNoticeLink', () => {
  it('opens the linked notice once the notices tab has landed', () => {
    pendingExternalNoticeLink.set({ sourceId: 'cse-undergrad', articleNo: '5847', source: 'push' });

    openPendingExternalNoticeLink(here);
    at = '/notices';
    frames.forEach((frame) => frame());

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/notices/[sourceId]/[articleNo]',
      params: { sourceId: 'cse-undergrad', articleNo: '5847' },
    });
  });

  it('opens nothing when no link is pending', () => {
    openPendingExternalNoticeLink(here);
    frames.forEach((frame) => frame());

    expect(router.push).not.toHaveBeenCalled();
  });

  it('drops the link when the user went elsewhere before the frame', () => {
    pendingExternalNoticeLink.set({ sourceId: 'cse-undergrad', articleNo: '5847', source: 'universal_link' });

    openPendingExternalNoticeLink(here);
    at = '/profile';
    frames.forEach((frame) => frame());

    expect(router.push).not.toHaveBeenCalled();
  });
});
