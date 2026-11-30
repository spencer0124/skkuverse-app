/**
 * The notice day arithmetic as it behaves today on a phone in Seoul. Every
 * case passes its own instant; the zone is pinned so the suite reads the same
 * on any machine.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tpl } from '@skkuverse/shared';
import { diffDays, formatDisplayDate, formatListDate, startOfLocalDay, startOfNextLocalDay } from './notice-date.rules';

const ORIGINAL_TZ = process.env.TZ;

beforeAll(() => {
  process.env.TZ = 'Asia/Seoul';
});

afterAll(() => {
  // WHY: Node stringifies env values, so assigning undefined would leave TZ as "undefined".
  if (ORIGINAL_TZ === undefined) delete process.env.TZ;
  else process.env.TZ = ORIGINAL_TZ;
});

describe('localDate', () => {
  it('runs in the KST zone', () => {
    // Assert
    expect(new Date(0).getTimezoneOffset()).toBe(-540);
  });

  it('starts a day at local midnight', () => {
    // Act
    const start = startOfLocalDay(new Date(2026, 9, 14, 15, 30));

    // Assert
    expect(start).toBe(new Date(2026, 9, 14).getTime());
  });

  it('counts whole days between two midnights', () => {
    // Arrange
    const from = startOfLocalDay(new Date(2026, 9, 14, 9));
    const to = startOfLocalDay(new Date(2026, 9, 25, 22));

    // Act
    const days = diffDays(from, to);

    // Assert
    expect(days).toBe(11);
  });
});

describe('startOfNextLocalDay', () => {
  it('names the coming KST midnight', () => {
    // Act
    const edge = startOfNextLocalDay(Date.parse('2026-11-20T23:59:00+09:00'));

    // Assert
    expect(edge).toBe(Date.parse('2026-11-21T00:00:00+09:00'));
  });

  it('names a whole day ahead from midnight itself', () => {
    // Act
    const edge = startOfNextLocalDay(Date.parse('2026-11-20T00:00:00+09:00'));

    // Assert
    expect(edge).toBe(Date.parse('2026-11-21T00:00:00+09:00'));
  });
});

describe('formatListDate', () => {
  const ko = (date: string, now: string) => formatListDate(date, new Date(now), (key, ...args) => tpl('ko', key, ...args));

  describe('near days read as relative', () => {
    it('calls the posting day today, from KST midnight to the last minute', () => {
      // Assert
      expect(ko('2026-11-20', '2026-11-20T00:00:00+09:00')).toBe('오늘');
      expect(ko('2026-11-20', '2026-11-20T23:59:00+09:00')).toBe('오늘');
    });

    it('turns to yesterday one minute after KST midnight', () => {
      // Assert
      expect(ko('2026-11-20', '2026-11-20T23:59:00+09:00')).toBe('오늘');
      expect(ko('2026-11-20', '2026-11-21T00:01:00+09:00')).toBe('어제');
    });

    it('counts two to six days back', () => {
      // Assert
      expect(ko('2026-11-20', '2026-11-22T12:00:00+09:00')).toBe('2일 전');
      expect(ko('2026-11-20', '2026-11-26T23:59:00+09:00')).toBe('6일 전');
    });

    it('keeps counting days across a new year, with no year shown', () => {
      // Assert
      expect(ko('2026-12-31', '2027-01-01T00:10:00+09:00')).toBe('어제');
      expect(ko('2026-12-30', '2027-01-02T09:00:00+09:00')).toBe('3일 전');
    });
  });

  describe('far days read as a date', () => {
    it('shows the month and day from the seventh day on', () => {
      // Assert
      expect(ko('2026-11-20', '2026-11-27T00:01:00+09:00')).toBe('11월 20일');
      expect(ko('2026-03-05', '2026-11-30T12:00:00+09:00')).toBe('3월 5일');
    });

    it('adds the year only when it differs from the KST year', () => {
      // Assert
      expect(ko('2025-11-20', '2026-11-30T12:00:00+09:00')).toBe('2025. 11. 20.');
      expect(ko('2026-12-31', '2027-01-10T12:00:00+09:00')).toBe('2026. 12. 31.');
      expect(ko('2027-01-01', '2027-01-10T12:00:00+09:00')).toBe('1월 1일');
    });

    it('reads the year in Seoul, where it is already January while UTC is still on December 31', () => {
      // Assert
      expect(ko('2026-12-25', '2027-01-01T00:10:00+09:00')).toBe('2026. 12. 25.');
    });

    it('shows a date that is still ahead as a date, never as a relative day', () => {
      // Assert
      expect(ko('2026-11-21', '2026-11-20T12:00:00+09:00')).toBe('11월 21일');
      expect(ko('2027-01-05', '2026-11-20T12:00:00+09:00')).toBe('2027. 1. 5.');
    });
  });

  it('reads the day on the KST calendar when the phone is set to another zone', () => {
    // Arrange
    process.env.TZ = 'America/New_York';

    try {
      // Act
      const label = ko('2026-11-20', '2026-11-21T00:01:00+09:00');

      // Assert
      expect(new Date(0).getTimezoneOffset()).not.toBe(-540);
      expect(label).toBe('어제');
    } finally {
      process.env.TZ = 'Asia/Seoul';
    }
  });

  it.each([
    ['ko', '오늘', '어제', '3일 전', '11월 20일', '2025. 11. 20.'],
    ['en', 'Today', 'Yesterday', '3 days ago', 'Nov 20', 'Nov 20, 2025'],
    ['zh', '今天', '昨天', '3天前', '11月20日', '2025年11月20日'],
  ] as const)('speaks %s', (lang, today, yesterday, threeDaysAgo, sameYear, otherYear) => {
    // Arrange
    const label = (date: string, now: string) =>
      formatListDate(date, new Date(now), (key, ...args) => tpl(lang, key, ...args));

    // Assert
    expect(label('2026-11-30', '2026-11-30T12:00:00+09:00')).toBe(today);
    expect(label('2026-11-29', '2026-11-30T12:00:00+09:00')).toBe(yesterday);
    expect(label('2026-11-27', '2026-11-30T12:00:00+09:00')).toBe(threeDaysAgo);
    expect(label('2026-11-20', '2026-12-30T12:00:00+09:00')).toBe(sameYear);
    expect(label('2025-11-20', '2026-11-30T12:00:00+09:00')).toBe(otherYear);
  });

  it.each(['', '2026-10', '2026-1-5', '2026-ab-14', '2026-13-01', '2026-00-10', '2026-10-32', '2026-10-00', '2026-02-31', '2026-10-14T00:00:00Z'])(
    'gives an empty string for "%s", so the caller drops the segment',
    (date) => {
      // Assert
      expect(ko(date, '2026-11-20T12:00:00+09:00')).toBe('');
    },
  );
});

describe('formatDisplayDate', () => {
  it('shows a date as YY.MM.DD', () => {
    // Assert
    expect(formatDisplayDate('2026-10-14')).toBe('26.10.14');
  });
});
