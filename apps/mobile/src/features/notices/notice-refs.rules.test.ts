import { describe, expect, it } from 'vitest';
import { toLinkHref, toLinkRowSubtitle, toLinkRowTitle, toMailtoHref, toTelHref } from './notice-refs.rules';
import type { NoticeRefLink } from './notice-refs.types';

describe('toLinkHref', () => {
  it.each([
    ['www.snukdt.com', 'https://www.snukdt.com'],
    ['example.edu/apply?x=1', 'https://example.edu/apply?x=1'],
    ['https://example.edu/a', 'https://example.edu/a'],
    ['HTTP://example.edu', 'HTTP://example.edu'],
    ['javascript:alert(1)', 'https://javascript:alert(1)'],
  ])('opens %s as %s', (url, href) => {
    // Act & Assert
    expect(toLinkHref(url)).toBe(href);
  });
});

describe('toTelHref', () => {
  it.each([
    ['02-740-1724', 'tel:027401724'],
    ['02.760.1092', 'tel:027601092'],
    [' +82-2-760-1092', 'tel:+8227601092'],
    ['031) 290-5832 (내선)', 'tel:0312905832'],
  ])('dials %s as %s', (value, href) => {
    // Act & Assert
    expect(toTelHref(value)).toBe(href);
  });
});

describe('toMailtoHref', () => {
  it('opens the address in mail', () => {
    // Act & Assert
    expect(toMailtoHref(' dellik@skku.edu ')).toBe('mailto:dellik@skku.edu');
  });
});

describe('toLinkRowTitle and toLinkRowSubtitle', () => {
  const link = (preview: NoticeRefLink['preview']): NoticeRefLink => ({
    url: 'https://apply.example.edu/form',
    domain: 'apply.example.edu',
    preview,
  });

  it.each<[string, NoticeRefLink, string, string | null]>([
    ['a preview with a site name', link({ title: '신청서', siteName: '성균관대학교' }), '신청서', '성균관대학교'],
    ['a preview with no site name', link({ title: '신청서', siteName: null }), '신청서', 'apply.example.edu'],
    ['no preview', link(null), 'apply.example.edu', null],
  ])('shows %s', (_case, input, title, subtitle) => {
    // Act & Assert
    expect([toLinkRowTitle(input), toLinkRowSubtitle(input)]).toEqual([title, subtitle]);
  });
});
