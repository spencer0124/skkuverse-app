import { describe, expect, it } from 'vitest';
import { isScheduleLink, parseScheduleLink, toScheduleRoute } from './deep-links.rules';

const PUSH_LINK = '/bus/schedule?groupId=campus&serviceId=campus-jain&date=2026-12-23';

describe('parseScheduleLink: the fields it keeps', () => {
  it('reads the group, the service and the date of the push link', () => {
    expect(parseScheduleLink(PUSH_LINK)).toStrictEqual({
      groupId: 'campus',
      serviceId: 'campus-jain',
      date: '2026-12-23',
    });
  });

  it('reads the keys in any order', () => {
    expect(parseScheduleLink('/bus/schedule?date=2026-12-23&groupId=campus&serviceId=campus-jain')).toStrictEqual({
      groupId: 'campus',
      serviceId: 'campus-jain',
      date: '2026-12-23',
    });
  });

  it.each([
    ['the group alone', '/bus/schedule?groupId=campus', { groupId: 'campus' }],
    ['a group and a service', '/bus/schedule?groupId=campus&serviceId=campus-jain', { groupId: 'campus', serviceId: 'campus-jain' }],
    ['a group and a date', '/bus/schedule?groupId=campus&date=2026-12-23', { groupId: 'campus', date: '2026-12-23' }],
  ])('leaves out a key the link does not carry: %s', (_label, link, expected) => {
    expect(parseScheduleLink(link)).toStrictEqual(expected);
  });

  it('keeps a leap day only in a leap year', () => {
    expect(parseScheduleLink('/bus/schedule?groupId=campus&date=2028-02-29')).toStrictEqual({
      groupId: 'campus',
      date: '2028-02-29',
    });
    expect(parseScheduleLink('/bus/schedule?groupId=campus&date=2026-02-29')).toStrictEqual({ groupId: 'campus' });
  });
});

describe('parseScheduleLink: a bad part is dropped and the rest is kept', () => {
  it.each([
    ['an uppercase slug', 'Campus-Jain'],
    ['a slug with an underscore', 'campus_jain'],
    ['a slug that starts with a hyphen', '-campus'],
    ['a slug with a doubled hyphen', 'campus--jain'],
    ['a slug with a trailing hyphen', 'campus-'],
    ['an encoded slash', 'campus%2Fjain'],
    ['an encoded space', 'campus%20jain'],
    ['an empty value', ''],
  ])('drops a serviceId that is %s', (_label, serviceId) => {
    expect(parseScheduleLink(`/bus/schedule?groupId=campus&serviceId=${serviceId}&date=2026-12-23`)).toStrictEqual({
      groupId: 'campus',
      date: '2026-12-23',
    });
  });

  it.each([
    ['a day February lacks', '2026-02-30'],
    ['a month 13', '2026-13-01'],
    ['a month 00', '2026-00-10'],
    ['a day 00', '2026-12-00'],
    ['a year 0000', '0000-01-01'],
    ['a one-digit day', '2026-12-3'],
    ['slashes', '2026/12/23'],
    ['no separators', '20261223'],
    ['a time after the day', '2026-12-23T00:00'],
    ['an empty value', ''],
  ])('drops a date that is %s', (_label, date) => {
    expect(parseScheduleLink(`/bus/schedule?groupId=campus&serviceId=campus-jain&date=${date}`)).toStrictEqual({
      groupId: 'campus',
      serviceId: 'campus-jain',
    });
  });

  it.each([
    ['an unknown key', `${PUSH_LINK}&extra=1`],
    ['the entry source key', `${PUSH_LINK}&source=push`],
    ['a key named for a prototype member', `${PUSH_LINK}&__proto__=x`],
    ['a pair with no equals sign', `${PUSH_LINK}&junk`],
    ['a doubled ampersand', '/bus/schedule?groupId=campus&&serviceId=campus-jain&date=2026-12-23'],
    ['a leading ampersand', '/bus/schedule?&groupId=campus&serviceId=campus-jain&date=2026-12-23'],
    ['a trailing ampersand', `${PUSH_LINK}&`],
    ['a pair with no key', `${PUSH_LINK}&=x`],
  ])('keeps the three fields beside %s', (_label, link) => {
    expect(parseScheduleLink(link)).toStrictEqual({
      groupId: 'campus',
      serviceId: 'campus-jain',
      date: '2026-12-23',
    });
  });

  it('keeps the first value of a repeated key', () => {
    expect(
      parseScheduleLink('/bus/schedule?groupId=campus&groupId=other&serviceId=campus-jain&serviceId=x&date=2026-12-23&date=2026-12-24'),
    ).toStrictEqual({ groupId: 'campus', serviceId: 'campus-jain', date: '2026-12-23' });
  });

  it('drops a repeated key whose first value is bad, rather than reading the next one', () => {
    expect(
      parseScheduleLink('/bus/schedule?groupId=campus&serviceId=Bad&serviceId=campus-jain&date=2026-02-30&date=2026-12-23'),
    ).toStrictEqual({ groupId: 'campus' });
  });

  it('drops a date that a fragment spoils', () => {
    expect(parseScheduleLink('/bus/schedule?groupId=campus&date=2026-12-23#top')).toStrictEqual({ groupId: 'campus' });
  });
});

describe('parseScheduleLink: no usable groupId', () => {
  it.each([
    ['none in the link', '/bus/schedule?serviceId=campus-jain&date=2026-12-23'],
    ['no query', '/bus/schedule'],
    ['an empty query', '/bus/schedule?'],
    ['an empty value', '/bus/schedule?groupId='],
    ['a key with no value', '/bus/schedule?groupId'],
    ['an uppercase slug', '/bus/schedule?groupId=Campus'],
    ['a slug with an underscore', '/bus/schedule?groupId=campus_jain'],
    ['a slug that starts with a hyphen', '/bus/schedule?groupId=-campus'],
    ['a slug with a doubled hyphen', '/bus/schedule?groupId=campus--jain'],
    ['an encoded slash', '/bus/schedule?groupId=campus%2Fjain'],
    ['a fragment that spoils it', '/bus/schedule?groupId=campus#top'],
    ['a bad first value that a second one would fix', '/bus/schedule?groupId=Campus&groupId=campus'],
  ])('returns null for %s', (_label, link) => {
    expect(parseScheduleLink(link)).toBeNull();
  });

  it.each([
    ['another path', '/bus/other?groupId=campus'],
    ['a longer path', '/bus/schedules?groupId=campus'],
    ['a path in another case', '/Bus/schedule?groupId=campus'],
    ['a path with no leading slash', 'bus/schedule?groupId=campus'],
    ['a trailing slash on the path', '/bus/schedule/?groupId=campus'],
    ['a dot segment', '/bus/./schedule?groupId=campus'],
    ['a fragment before the query', '/bus/schedule#top?groupId=campus'],
    ['an https address', 'https://skkuverse.com/bus/schedule?groupId=campus'],
    ['a custom-scheme address', 'skkuverse://bus/schedule?groupId=campus'],
    ['a leading space', ' /bus/schedule?groupId=campus'],
    ['an empty string', ''],
  ])('returns null for %s, which is no schedule link at all', (_label, link) => {
    expect(parseScheduleLink(link)).toBeNull();
  });
});

describe('isScheduleLink', () => {
  it.each(['/bus/schedule', '/bus/schedule?', PUSH_LINK, '/bus/schedule?groupId=Campus', '/bus/schedule?junk'])(
    'is true for %s, whatever its query holds',
    (link) => {
      expect(isScheduleLink(link)).toBe(true);
    },
  );

  it.each([
    '/bus/other',
    '/bus/schedules?groupId=campus',
    '/bus/schedule/',
    '/bus/schedule/?groupId=campus',
    '/bus/schedule#top',
    '/Bus/schedule',
    'bus/schedule',
    'https://skkuverse.com/bus/schedule',
    '',
  ])('is false for %s', (link) => {
    expect(isScheduleLink(link)).toBe(false);
  });
});

describe('toScheduleRoute', () => {
  it('writes the push link back as the push link', () => {
    expect(toScheduleRoute({ groupId: 'campus', serviceId: 'campus-jain', date: '2026-12-23' })).toBe(PUSH_LINK);
  });

  it('writes the keys in one order and leaves out the ones the link lacks', () => {
    expect(toScheduleRoute({ groupId: 'campus' })).toBe('/bus/schedule?groupId=campus');
    expect(toScheduleRoute({ groupId: 'campus', date: '2026-12-23' })).toBe(
      '/bus/schedule?groupId=campus&date=2026-12-23',
    );
  });

  it('reads back as the link it was written from', () => {
    const link = { groupId: 'campus', serviceId: 'campus-injain' };
    expect(parseScheduleLink(toScheduleRoute(link))).toStrictEqual(link);
  });
});
