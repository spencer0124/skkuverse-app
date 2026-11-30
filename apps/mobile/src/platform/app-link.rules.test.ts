import { describe, expect, test } from 'vitest';
import { APP_LINK_HOSTS } from '../../config/external-apps';
import { handsOffToOs, isAppLinkUrl } from './app-link.rules';

describe('isAppLinkUrl', () => {
  test.each([
    'https://www.instagram.com/p/AbCd_12/',
    'https://instagram.com/skkuverse.app',
    'https://m.instagram.com/reel/AbCd_12/',
    'https://WWW.INSTAGRAM.COM/skkuverse.app',
    'https://open.kakao.com/o/gAbCd12',
    'https://pf.kakao.com/_xAbCd',
    'https://www.youtube.com/watch?v=abc',
    'https://m.youtube.com/watch?v=abc',
    'https://youtu.be/abc',
    'https://zoom.us/j/123',
    'https://skku-edu.zoom.us/j/123?pwd=x',
  ])('%s opens in its app', (url) => {
    expect(isAppLinkUrl(url)).toBe(true);
  });

  test.each([
    'http://www.instagram.com/p/AbCd_12/',
    'instagram://p/AbCd_12',
    'https://instagram.com.example.com/p/AbCd_12/',
    'https://notinstagram.com/p/AbCd_12/',
    'https://forms.gle/abc',
    'https://www.skku.edu/skku/campus/support/notice.do',
    'https://kakao.com/',
    'https://bit.ly/abc',
    'not a url',
  ])('%s stays in the in-app browser', (url) => {
    expect(isAppLinkUrl(url)).toBe(false);
  });

  test('every listed host is a bare lowercase host', () => {
    for (const host of APP_LINK_HOSTS) expect(host).toMatch(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/);
  });
});

describe('handsOffToOs', () => {
  test('a top-frame app link goes to the OS', () => {
    expect(handsOffToOs({ url: 'https://www.instagram.com/p/AbCd_12/', isTopFrame: true })).toBe(true);
    expect(handsOffToOs({ url: 'https://open.kakao.com/o/gAbCd12' })).toBe(true);
  });

  test('an embed in an iframe keeps loading in place', () => {
    expect(handsOffToOs({ url: 'https://www.instagram.com/p/AbCd_12/embed/', isTopFrame: false })).toBe(false);
    expect(handsOffToOs({ url: 'https://www.youtube.com/embed/abc', isTopFrame: false })).toBe(false);
  });

  test('any other address loads', () => {
    expect(handsOffToOs({ url: 'https://eskara.miniapp.skkuverse.com/', isTopFrame: true })).toBe(false);
    expect(handsOffToOs({ url: 'about:blank' })).toBe(false);
  });
});
