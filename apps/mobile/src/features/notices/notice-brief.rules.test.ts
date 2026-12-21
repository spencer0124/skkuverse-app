import { describe, expect, it } from 'vitest';
import { parseOrThrow } from '@skkuverse/shared';
import dummies from './__fixtures__/notice-briefs.json';
import detail from './__fixtures__/notice-detail.json';
import { noticeDetailSchema } from './notices.schema';
import {
  hasAttachmentNote,
  hasNoticeBriefRefs,
  hasViewAllUnderBullets,
  toFullBodyMarkdown,
  toNoticeBrief,
  toNoticeBriefParts,
  toAlsoPostedOnBoards,
  toNoticeBriefBoards,
  toPostedDateLabel,
  toPostedMonthDay,
} from './notice-brief.rules';
import type { NoticeBrief } from './notice-brief.types';
import type { NoticeDetail } from './notices.types';

const notice = parseOrThrow(noticeDetailSchema, detail.data, 'notices.detail');
const all = dummies.map((raw) => parseOrThrow(noticeDetailSchema, raw, 'notices.dummy'));
const briefs = all.map((dummy) => toNoticeBrief({ notice: dummy, boardName: null }));
const briefOf = (overrides: Partial<NoticeDetail>): NoticeBrief =>
  toNoticeBrief({ notice: { ...notice, ...overrides }, boardName: null });

describe('toPostedMonthDay', () => {
  it('reads the KST calendar day from a bare date or from KST midnight', () => {
    expect(toPostedMonthDay('2026-11-19')).toEqual({ month: 11, day: 19 });
    expect(toPostedMonthDay('2026-03-05T00:00:00+09:00')).toEqual({ month: 3, day: 5 });
  });

  it('gives null for a date it cannot read, so the caller drops the segment', () => {
    expect(toPostedMonthDay('')).toBeNull();
    expect(toPostedMonthDay('not a date')).toBeNull();
  });
});

describe('toPostedDateLabel', () => {
  const now = new Date('2026-11-28T03:00:00Z');

  it.each([
    { postedAt: '2026-11-04', expected: { kind: 'thisYear', month: 11, day: 4 } },
    { postedAt: '2026-01-01', expected: { kind: 'thisYear', month: 1, day: 1 } },
    { postedAt: '2025-12-31', expected: { kind: 'otherYear', label: '25.12.31' } },
    { postedAt: '2024-03-05', expected: { kind: 'otherYear', label: '24.03.05' } },
  ])('reads $postedAt as $expected.kind', ({ postedAt, expected }) => {
    expect(toPostedDateLabel(postedAt, now)).toEqual(expected);
  });

  it('takes this year from the Seoul calendar, where the new year starts nine hours before UTC', () => {
    const kstNewYearsDay = new Date('2026-12-31T15:30:00Z');

    expect(toPostedDateLabel('2026-12-31', kstNewYearsDay)).toEqual({ kind: 'otherYear', label: '26.12.31' });
    expect(toPostedDateLabel('2027-01-01', kstNewYearsDay)).toEqual({ kind: 'thisYear', month: 1, day: 1 });
  });

  it('shows the day alone for a board that sends a time with it', () => {
    const parsed = parseOrThrow(noticeDetailSchema, { ...detail.data, date: '2025-10-01 11:25' }, 'notices.detail');

    const brief = toNoticeBrief({ notice: parsed, boardName: null });

    expect(toPostedDateLabel(brief.source.postedAt, now)).toEqual({ kind: 'otherYear', label: '25.10.01' });
  });

  it('gives null for a date it cannot read, so the pill drops the segment', () => {
    expect(toPostedDateLabel('', now)).toBeNull();
    expect(toPostedDateLabel('not a date', now)).toBeNull();
  });
});

describe('toFullBodyMarkdown', () => {
  it('is the body as sent', () => {
    expect(toFullBodyMarkdown({ markdown: '**See** the notice.' })).toBe('**See** the notice.');
  });

  it('is null when the body is blank or missing', () => {
    expect(toFullBodyMarkdown({ markdown: '  ' })).toBeNull();
    expect(toFullBodyMarkdown({ markdown: null })).toBeNull();
  });
});

describe('toNoticeBriefParts', () => {
  const bare = briefOf({ schedule: null, brief: null, audience: null, refs: null, attachments: [], contentMarkdown: null });
  const answer = { noticeLanguage: 'ko' as const, bullets: [{ text: 'a' }] };
  const audience = { level: { include: ['grad' as const] }, status: { include: [] } };
  const schedule = [
    { id: 'a', title: '설명회', status: 'scheduled' as const, start: { date: '2026-12-02' }, occurrences: [], omittedCount: 0 },
  ];

  const partsOf = (brief: NoticeBrief, hasFullBody: boolean) => toNoticeBriefParts(brief, hasFullBody).map(({ part }) => part);
  const links = { ...bare.refs, links: [{ rawUrl: 'a.example', domain: 'a.example', preview: null }] };

  it('orders the audience, the timeline, the bullets, the refs and the full text, leaving out each one with nothing to show', () => {
    expect(partsOf(bare, false)).toEqual([]);
    expect(partsOf({ ...bare, answer }, false)).toEqual(['bullets']);
    expect(partsOf({ ...bare, audience }, false)).toEqual(['audience']);
    expect(partsOf({ ...bare, schedule, answer, audience, refs: links }, false)).toEqual(['audience', 'schedule', 'bullets', 'refs']);
  });

  it('puts the way to the full text under the bullets, and at the end only when there are no bullets', () => {
    expect(hasViewAllUnderBullets({ ...bare, answer }, true)).toBe(true);
    expect(partsOf({ ...bare, answer, refs: links }, true)).toEqual(['bullets', 'refs']);
    expect(hasViewAllUnderBullets(bare, true)).toBe(false);
    expect(partsOf({ ...bare, refs: links }, true)).toEqual(['refs', 'body']);
    expect(hasViewAllUnderBullets({ ...bare, answer }, false)).toBe(false);
  });

  it('puts the images under the bullets, and at the end only when there are no bullets', () => {
    const images = [{ url: 'https://example.com/a.png', alt: '', hintWidth: null, hintHeight: null }];

    expect(partsOf({ ...bare, answer, images, refs: links }, false)).toEqual(['bullets', 'refs']);
    expect(partsOf({ ...bare, images, refs: links }, false)).toEqual(['refs', 'body']);
  });

  it('keeps the bullets part for the attachment note, with the way to the full text under it', () => {
    const attached = { ...bare, refs: { ...bare.refs, attachments: [{ name: 'form.hwp', url: 'https://x.example/1' }] } };

    expect(partsOf(attached, true)).toEqual(['bullets', 'refs']);
    expect(hasViewAllUnderBullets(attached, true)).toBe(true);
  });

  it('draws a divider between parts, except between the audience and the timeline', () => {
    const slots = toNoticeBriefParts({ ...bare, schedule, answer, audience }, false);

    expect(slots).toEqual([
      { part: 'audience', hasDividerBefore: false },
      { part: 'schedule', hasDividerBefore: false },
      { part: 'bullets', hasDividerBefore: true },
    ]);
    expect(toNoticeBriefParts({ ...bare, schedule, answer }, false)).toEqual([
      { part: 'schedule', hasDividerBefore: false },
      { part: 'bullets', hasDividerBefore: true },
    ]);
  });
});

describe('toNoticeBrief', () => {
  it('carries a notice over with its attachments, its refs and its audience', () => {
    const refs = { links: [{ rawUrl: 'https://a.example/x', domain: 'a.example', preview: null }], phones: [{ value: '02-1-2' }], emails: [{ value: 'a@b.c' }] };
    const audience = { level: { include: ['undergrad' as const] }, status: { include: [] } };

    const brief = toNoticeBrief({ notice: { ...notice, refs, audience }, boardName: 'Board' });

    expect(brief.title).toBe(notice.title);
    expect(brief.source.boardName).toBe('Board');
    expect(brief.source.url).toBe(notice.sourceUrl);
    expect(brief.refs).toEqual({ attachments: notice.attachments, ...refs });
    expect(brief.audience).toEqual(audience);
  });

  it('lists every attachment, and draws none of them as an image', () => {
    const attachments = [
      { name: 'a.jpg', url: 'https://x.example/1' },
      { name: 'form.hwp', url: 'https://x.example/2' },
      { name: 'b.PNG', url: 'https://x.example/3' },
    ];

    const brief = briefOf({ attachments, contentMarkdown: null });

    expect(brief.refs.attachments).toEqual(attachments);
    expect(brief.images).toEqual([]);
  });

  it('draws only the body images, in body order, leaving out small ones', () => {
    const contentMarkdown = '![{800x600}](https://x.example/b1.png)\n\n![{w16} dot](https://x.example/dot.gif) ![](https://x.example/b2.png)';
    const attachments = [{ name: 'a.jpg', url: 'https://x.example/1' }];

    const brief = briefOf({ contentMarkdown, attachments });

    expect(brief.images).toEqual([
      { url: 'https://x.example/b1.png', alt: '', hintWidth: 800, hintHeight: 600 },
      { url: 'https://x.example/b2.png', alt: '', hintWidth: null, hintHeight: null },
    ]);
  });

  it('draws an image once when the body repeats its URL', () => {
    const contentMarkdown = '![](https://x.example/p.png)\n\n![](https://x.example/p.png)';

    const brief = briefOf({ contentMarkdown });

    expect(brief.images.map((image) => image.url)).toEqual(['https://x.example/p.png']);
  });

  it('has only the attachments when the notice has no refs', () => {
    const brief = briefOf({ refs: null });

    expect(brief.refs).toEqual({ attachments: notice.attachments, links: [], phones: [], emails: [] });
  });

  it('carries the schedule the notice came with', () => {
    const schedule = [
      { id: 'a', title: '설명회', status: 'scheduled' as const, start: { date: '2026-12-02' }, occurrences: [{ start: { date: '2026-12-02' } }], omittedCount: 0 },
    ];

    expect(briefOf({ schedule }).schedule).toEqual(schedule);
  });
});

describe('toNoticeBrief answer', () => {
  it('takes the language and the bullets of the brief the server sent', () => {
    const sent = { noticeLanguage: null, bullets: [{ text: '12/5까지' }] };

    expect(briefOf({ brief: sent }).answer).toEqual(sent);
  });

  it('has no answer when the brief is null', () => {
    expect(briefOf({ brief: null }).answer).toBeNull();
  });

  it('has no answer when the brief has no bullets', () => {
    expect(briefOf({ brief: { noticeLanguage: 'ko', bullets: [] } }).answer).toBeNull();
  });
});

describe('hasAttachmentNote', () => {
  const attachments = [{ name: 'form.hwp', url: 'https://x.example/1' }];
  const sent = { noticeLanguage: 'ko' as const, bullets: [{ text: '12/5까지' }] };

  it.each([
    ['no brief and an attachment', { brief: null, attachments }, true],
    ['no brief and no attachment', { brief: null, attachments: [] }, false],
    ['a brief and an attachment', { brief: sent, attachments }, false],
  ])('with %s, shows the note: %s', (_case, overrides, hasNote) => {
    expect(hasAttachmentNote(briefOf(overrides))).toBe(hasNote);
  });
});

describe('the dummy notices', () => {
  it('are read whole by the real parser, each at a unique notice path', () => {
    expect(all).toHaveLength(dummies.length);
    expect(new Set(all.map((d) => `${d.sourceId}/${d.articleNo}`)).size).toBe(all.length);
    for (const dummy of all) {
      expect(dummy.sourceUrl).toMatch(/^https:\/\//);
      expect(dummy.brief?.bullets.length ?? 0).toBeLessThanOrEqual(3);
    }
  });

  it('keep skku-main 139500 with every block null', () => {
    const dummy = all.find((d) => d.sourceId === 'skku-main' && d.articleNo === 139500);

    expect(dummy).toMatchObject({ schedule: null, brief: null, audience: null, refs: null });
  });

  it('cover the next wire: an English brief, a link with no scheme, two phones, a long title', () => {
    expect(all.some((d) => d.brief?.noticeLanguage === 'en')).toBe(true);
    expect(all.some((d) => d.refs?.links.some((l) => !/^https?:/.test(l.rawUrl)))).toBe(true);
    expect(briefs.some((b) => hasNoticeBriefRefs(b) && b.refs.phones.length >= 2)).toBe(true);
    expect(all.some((d) => d.title.length >= 60)).toBe(true);
  });
});

describe('toAlsoPostedOnBoards', () => {
  const copy = (sourceId: string, sourceName: string, rawPostedAt: string) => ({
    sourceId,
    articleNo: 9,
    sourceName,
    rawPostedAt,
    sourceUrl: `https://x/${sourceId}`,
  });

  it('is empty when nothing else carries the notice', () => {
    expect(toAlsoPostedOnBoards({ alsoPostedOn: [] })).toEqual([]);
  });

  it('lists each copy in the server order with its own name, day and url', () => {
    const alsoPostedOn = [copy('b', '둘째 게시판', '2026-11-26 14:55'), copy('a', '첫째 게시판', '2026-11-25')];

    expect(toAlsoPostedOnBoards({ alsoPostedOn })).toEqual([
      { boardName: '둘째 게시판', postedAt: '2026-11-26', url: 'https://x/b' },
      { boardName: '첫째 게시판', postedAt: '2026-11-25', url: 'https://x/a' },
    ]);
  });

  it('is what toNoticeBrief carries as alsoPostedOn, apart from the notice own board', () => {
    const alsoPostedOn = [copy('b', 'B', '2026-11-26')];

    const brief = toNoticeBrief({ notice: { ...notice, alsoPostedOn }, boardName: 'Own' });

    expect(brief.alsoPostedOn).toEqual([{ boardName: 'B', postedAt: '2026-11-26', url: 'https://x/b' }]);
    expect(brief.source).toMatchObject({ boardName: 'Own', url: notice.sourceUrl });
  });
});

describe('toNoticeBriefBoards', () => {
  it('puts the notice own board first, then each copy in the server order', () => {
    const copies = [
      { boardName: '둘째 게시판', postedAt: '2026-11-26', url: 'https://x/b' },
      { boardName: '첫째 게시판', postedAt: '2026-11-25', url: 'https://x/a' },
    ];
    const brief = { ...briefOf({}), alsoPostedOn: copies };

    expect(toNoticeBriefBoards(brief).map(({ url }) => url)).toEqual([brief.source.url, 'https://x/b', 'https://x/a']);
  });

  it('is the own board alone when nothing else carries the notice', () => {
    const brief = { ...briefOf({}), alsoPostedOn: [] };

    expect(toNoticeBriefBoards(brief)).toHaveLength(1);
  });
});
