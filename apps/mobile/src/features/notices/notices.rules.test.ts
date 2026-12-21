import { describe, expect, it } from 'vitest';
import { parseOrThrow } from '@skkuverse/shared';
import tabs from './__fixtures__/notice-tabs.json';
import { noticeTabsSchema } from './notices.schema';
import { showsOnboardingLanding, toBoardName, toListTitle, toSourceName, toTabEmoji } from './notices.rules';

describe('showsOnboardingLanding', () => {
  it.each([
    { isAnonymous: true, onboardingCompleted: false, landing: true },
    { isAnonymous: true, onboardingCompleted: true, landing: true },
    { isAnonymous: false, onboardingCompleted: false, landing: true },
    { isAnonymous: false, onboardingCompleted: true, landing: false },
  ])('anonymous $isAnonymous, onboarded $onboardingCompleted -> landing $landing', ({ landing, ...inputs }) => {
    const shows = showsOnboardingLanding(inputs);

    expect(shows).toBe(landing);
  });
});

describe('toSourceName', () => {
  const config = parseOrThrow(noticeTabsSchema, tabs.data, 'notices.tabs');

  it.each([
    ['a fixed tab', 'skku-notice02', '성균관대_통합(학사)'],
    ['a picker source', 'cheme', '화학공학과'],
    ['a source in a later picker tab', 'lib-nsc', '삼성학술정보관'],
    ['a source no tab lists', 'nowhere', null],
  ])('names %s', (_name, sourceId, expected) => {
    expect(toSourceName(config, sourceId)).toBe(expected);
  });

  it('names nothing before the config arrives', () => {
    expect(toSourceName(undefined, 'skku-notice02')).toBeNull();
  });
});

describe('toBoardName', () => {
  const config = parseOrThrow(noticeTabsSchema, tabs.data, 'notices.tabs');

  it('names a listed source by the tab config, not by the notice', () => {
    expect(toBoardName(config, { sourceId: 'cheme', department: '화학공학과 홈페이지' })).toBe('화학공학과');
  });

  it.each([
    ['a source no tab lists', config],
    ['a config that has not arrived', undefined],
  ])('falls back to the notice department for %s', (_name, noConfig) => {
    expect(toBoardName(noConfig, { sourceId: 'nowhere', department: '학사과' })).toBe('학사과');
  });

  it('names nothing when the notice has no department either', () => {
    expect(toBoardName(config, { sourceId: 'nowhere', department: null })).toBeNull();
  });
});

describe('toTabEmoji', () => {
  const config = parseOrThrow(noticeTabsSchema, tabs.data, 'notices.tabs');

  it.each([
    ['a picker source', 'cheme', '🎓'],
    ['a fixed tab', 'skku-notice02', '📖'],
    ['a source in a later picker tab', 'lib-nsc', '📚'],
  ])('takes the emoji of the tab that lists %s', (_name, sourceId, expected) => {
    expect(toTabEmoji(config, sourceId)).toBe(expected);
  });

  it('falls back for a source no tab lists', () => {
    expect(toTabEmoji(config, 'nowhere')).toBe('📌');
  });

  it('falls back for a tab key this build has no emoji for', () => {
    const unknown = { ...config, tabs: [{ key: 'brand-new', label: 'New', tabMode: 'fixed' as const, fixed: { sourceId: 'x', name: 'X', campus: 'both' } }] };

    expect(toTabEmoji(unknown, 'x')).toBe('📌');
  });

  it('falls back before the config arrives', () => {
    expect(toTabEmoji(undefined, 'cheme')).toBe('📌');
  });
});

describe('toListTitle', () => {
  const item = { title: '2027년도 장학생 선발 안내' };

  it('shows the list title when the server sent one', () => {
    expect(toListTitle({ ...item, listTitle: '2027년도 장학생 선발' })).toBe('2027년도 장학생 선발');
  });

  it('falls back to the title when there is none', () => {
    expect(toListTitle({ ...item, listTitle: null })).toBe(item.title);
  });

  it('treats an empty or blank list title as none', () => {
    expect(toListTitle({ ...item, listTitle: '' })).toBe(item.title);
    expect(toListTitle({ ...item, listTitle: '   ' })).toBe(item.title);
  });
});
