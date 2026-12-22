import { describe, expect, it } from 'vitest';
import {
  TAXI_GENERIC_FAILURE,
  TAXI_NETWORK_FAILURE,
  TAXI_REFUSAL_COPY,
  clampCodePoints,
  codePointLength,
  commentTeaser,
  decideTaxiAccess,
  decideTaxiStatus,
  formatDepartRange,
  hasLineBreak,
  isCommentValid,
  isAlreadyReported,
  kstDateKey,
  refusalReasonOf,
  showsTaxiSignIn,
  toCommentRows,
  toRefusalMessage,
  toSingleLine,
  toStatusKinds,
} from './taxi.rules';
import type { TaxiComment, TaxiPost } from './taxi.types';

const NOW = Date.UTC(2026, 11, 22, 3, 0, 0);

function post(overrides: Partial<TaxiPost> = {}): TaxiPost {
  return {
    id: 'p1',
    authorUid: 'author',
    authorTag: 'abc#4821',
    route: 'hssc_to_nsc',
    place: { id: 'gate', label: '정문' },
    departFrom: NOW + 3_600_000,
    departTo: NOW + 7_200_000,
    note: '',
    participantUids: ['author'],
    participants: [{ uid: 'author', tag: 'abc#4821' }],
    closedByAuthor: false,
    commentCount: 0,
    ...overrides,
  };
}

describe('text length', () => {
  it('counts an emoji and a combined syllable as one code point each', () => {
    expect(codePointLength('가나다')).toBe(3);
    expect(codePointLength('🚕🚕')).toBe(2);
    expect('🚕'.length).toBe(2);
  });

  it('clamps by code point without splitting a surrogate pair', () => {
    expect(clampCodePoints('🚕🚕🚕', 2)).toBe('🚕🚕');
    expect(clampCodePoints('abc', 5)).toBe('abc');
  });

  it('finds every kind of line break and folds them to a space', () => {
    expect(hasLineBreak('a\nb')).toBe(true);
    expect(hasLineBreak('a\r\nb')).toBe(true);
    expect(hasLineBreak('a\u2028b')).toBe(true);
    expect(hasLineBreak('ab')).toBe(false);
    expect(toSingleLine('a\r\n\nb')).toBe('a b');
  });
});

describe('showsTaxiSignIn', () => {
  it.each([
    [{ isAnonymous: true, uid: 'u' }, true],
    [{ isAnonymous: false, uid: null }, true],
    [{ isAnonymous: true, uid: null }, true],
    [{ isAnonymous: false, uid: 'u' }, false],
  ])('%j -> %s', (input, expected) => {
    expect(showsTaxiSignIn(input)).toBe(expected);
  });
});

describe('decideTaxiStatus', () => {
  const at = (departTo: number, extra: Partial<TaxiPost> = {}) => decideTaxiStatus(post({ departTo, ...extra }), NOW);

  it('is past only strictly after departTo', () => {
    expect(at(NOW - 1).isPast).toBe(true);
    expect(at(NOW).isPast).toBe(false);
    expect(at(NOW + 1).isPast).toBe(false);
  });

  it('is complete at 4 participants, not at 3', () => {
    const uids = (n: number) => Array.from({ length: n }, (_, i) => `u${i}`);
    expect(at(NOW, { participantUids: uids(3) }).isComplete).toBe(false);
    expect(at(NOW, { participantUids: uids(4) }).isComplete).toBe(true);
    expect(at(NOW, { participantUids: uids(5) }).isComplete).toBe(true);
  });

  it('is complete when the author closed it, whatever the headcount', () => {
    expect(at(NOW, { closedByAuthor: true }).isComplete).toBe(true);
  });
});

describe('toStatusKinds', () => {
  it.each([
    [{ isPast: false, isComplete: false }, ['recruiting']],
    [{ isPast: false, isComplete: true }, ['complete']],
    [{ isPast: true, isComplete: false }, ['past']],
    [{ isPast: true, isComplete: true }, ['past', 'complete']],
  ])('%j -> %j', (status, labels) => {
    expect(toStatusKinds(status)).toEqual(labels);
  });
});

describe('decideTaxiAccess', () => {
  const full = ['author', 'a', 'b', 'c'];

  it('lets a visitor join an open post and nothing else', () => {
    const access = decideTaxiAccess(post(), 'visitor', NOW);
    expect(access).toMatchObject({
      role: 'visitor',
      canJoin: true,
      canLeave: false,
      canComment: false,
      canDelete: false,
      canReport: true,
    });
  });

  it('refuses a join on a complete post', () => {
    expect(decideTaxiAccess(post({ participantUids: full }), 'visitor', NOW).canJoin).toBe(false);
    expect(decideTaxiAccess(post({ closedByAuthor: true }), 'visitor', NOW).canJoin).toBe(false);
  });

  it('removes every participation button once departTo has passed', () => {
    const past = (uid: string) => decideTaxiAccess(post({ departTo: NOW - 1, participantUids: ['author', 'p'] }), uid, NOW);
    expect(past('visitor').canJoin).toBe(false);
    expect(past('p').canLeave).toBe(false);
    expect(past('author')).toMatchObject({ canRemoveParticipants: false, canToggleClosed: false, canDelete: true });
    expect(past('p').canComment).toBe(true);
  });

  it('lets a participant leave and the author not', () => {
    const p = post({ participantUids: ['author', 'p'] });
    expect(decideTaxiAccess(p, 'p', NOW)).toMatchObject({ role: 'participant', canLeave: true, canComment: true });
    expect(decideTaxiAccess(p, 'author', NOW)).toMatchObject({ role: 'author', canLeave: false, canRemoveParticipants: true, canToggleClosed: true });
  });

  it('hides the report button on the author’s own post', () => {
    expect(decideTaxiAccess(post(), 'author', NOW).canReport).toBe(false);
  });

  it('gives a signed-out reader nothing to do', () => {
    expect(decideTaxiAccess(post(), null, NOW)).toMatchObject({ canJoin: false, canReport: false, canComment: false });
  });
});

describe('isCommentValid', () => {
  it.each([
    ['', false],
    ['   \n ', false],
    ['a', true],
    ['한\n줄', true],
    ['🚕'.repeat(300), true],
    ['🚕'.repeat(301), false],
    [`  ${'a'.repeat(300)}  `, true],
  ])('%j -> %s', (text, expected) => {
    expect(isCommentValid(text)).toBe(expected);
  });
});

describe('comments', () => {
  const c = (overrides: Partial<TaxiComment>): TaxiComment => ({
    id: 'c1',
    authorUid: 'p',
    authorTag: 'xyz#1',
    text: 'hi',
    deleted: false,
    createdAt: 1,
    ...overrides,
  });

  it('keeps createdAt order and breaks a tie on the id', () => {
    const rows = toCommentRows([c({ id: 'b', createdAt: 5 }), c({ id: 'a', createdAt: 5 }), c({ id: 'z', createdAt: 1 })], 'author', 'p');
    expect(rows.map((r) => r.id)).toEqual(['z', 'a', 'b']);
  });

  it('renders a deleted comment as a placeholder with no other field', () => {
    expect(toCommentRows([c({ deleted: true, authorUid: null, text: '', authorTag: '' })], 'author', 'p')).toEqual([{ kind: 'deleted', id: 'c1' }]);
  });

  it('marks the post author by uid, never by tag', () => {
    const [byAuthor, other] = toCommentRows(
      [c({ id: 'a', authorUid: 'author', authorTag: 'same#1', createdAt: 1 }), c({ id: 'b', authorUid: 'p', authorTag: 'same#1', createdAt: 2 })],
      'author',
      'p',
    );
    expect(byAuthor).toMatchObject({ isPostAuthor: true, isMine: false });
    expect(other).toMatchObject({ isPostAuthor: false, isMine: true });
  });

  it('teases the count for a non-participant', () => {
    expect(commentTeaser(3)).toBe('댓글 3개, 참여하면 볼 수 있어요');
  });
});

describe('KST formatting', () => {
  const kst = (m: number, d: number, h: number, min: number) => Date.UTC(2026, m - 1, d, h - 9, min);

  it('reads the KST date where UTC is still the day before', () => {
    expect(kstDateKey(kst(12, 23, 0, 10))).toBe('2026-12-23');
    expect(kst(12, 23, 0, 10)).toBe(Date.UTC(2026, 11, 22, 15, 10));
  });

  it.each([
    [kst(12, 23, 8, 30), kst(12, 23, 8, 30), '12/23(수) 08:30'],
    [kst(12, 23, 8, 30), kst(12, 23, 9, 0), '12/23(수) 08:30 ~ 09:00'],
    [kst(12, 23, 23, 30), kst(12, 24, 0, 20), '12/23(수) 23:30 ~ 12/24(목) 00:20'],
  ])('formats %s to %s as %s', (from, to, expected) => {
    expect(formatDepartRange(from, to)).toBe(expected);
  });
});

describe('refusal copy', () => {
  const CONTRACT_REASONS = [
    'sign-in required',
    'not-skku',
    'bad-input',
    'unknown-route',
    'bad-place',
    'bad-note',
    'bad-depart-time',
    'bad-depart-range',
    'depart-in-past',
    'depart-too-far',
    'suspended',
    'open-pool-cap',
    'post-interval',
    'no-post',
    'post-departed',
    'already-joined',
    'removed',
    'rejoin-used',
    'post-closed',
    'post-full',
    'author-cannot-leave',
    'not-participant',
    'not-author',
    'cannot-remove-self',
    'bad-text',
    'comment-cap',
    'comment-interval',
    'no-comment',
    'already-deleted',
    'bad-reason',
    'already-reported',
  ];

  it.each(CONTRACT_REASONS)('has Korean copy for %s', (reason) => {
    expect(TAXI_REFUSAL_COPY).toHaveProperty([reason]);
    expect(refusalReasonOf({ message: reason })).toBe(reason);
    expect(toRefusalMessage({ code: 'permission-denied', message: reason })).toMatch(/[가-힣]/);
  });

  it('has no copy the contract does not list', () => {
    expect(Object.keys(TAXI_REFUSAL_COPY).sort()).toEqual([...CONTRACT_REASONS].sort());
  });

  it('reads a reason behind a bracketed code prefix', () => {
    expect(refusalReasonOf({ message: '[functions/permission-denied] suspended' })).toBe('suspended');
  });

  it('shows the generic message for an unknown reason and the network message for a transport failure', () => {
    expect(toRefusalMessage({ code: 'permission-denied', message: 'a-new-reason' })).toBe(TAXI_GENERIC_FAILURE);
    expect(toRefusalMessage(new Error('boom'))).toBe(TAXI_GENERIC_FAILURE);
    expect(toRefusalMessage(null)).toBe(TAXI_GENERIC_FAILURE);
    expect(toRefusalMessage({ code: 'functions/unavailable', message: 'unavailable' })).toBe(TAXI_NETWORK_FAILURE);
    expect(toRefusalMessage({ code: 'deadline-exceeded', message: 'x' })).toBe(TAXI_NETWORK_FAILURE);
  });

  it('knows an already-reported refusal', () => {
    expect(isAlreadyReported({ code: 'already-exists', message: 'already-reported' })).toBe(true);
    expect(isAlreadyReported({ code: 'already-exists', message: 'already-joined' })).toBe(false);
  });
});
