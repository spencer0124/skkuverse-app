import { describe, expect, it } from 'vitest';
import {
  TAXI_GENERIC_FAILURE,
  TAXI_NETWORK_FAILURE,
  TAXI_REFUSAL_COPY,
  clampCodePoints,
  codePointLength,
  commentTeaser,
  OTHER_CHOICE,
  decideStatusKind,
  decideTaxiAccess,
  decideTaxiStatus,
  formatDepartAt,
  hasLineBreak,
  isCommentValid,
  isAlreadyReported,
  isPlaceDetailValid,
  kstDateKey,
  refusalReasonOf,
  showsTaxiSignIn,
  toCommentRows,
  toRefusalMessage,
  toChoiceLabel,
  toHeadcount,
  toPlaceChoices,
  toPlaceText,
  toPlacesStatus,
  toSingleLine,
} from './taxi.rules';
import type { TaxiComment, TaxiPost } from './taxi.types';

const NOW = Date.UTC(2026, 11, 22, 3, 0, 0);

function post(overrides: Partial<TaxiPost> = {}): TaxiPost {
  return {
    id: 'p1',
    authorUid: 'author',
    authorTag: 'abc#4821',
    from: { group: 'hssc', label: '인사캠', detail: '정문' },
    to: { group: 'nsc', label: '자과캠', detail: '정문' },
    departAt: NOW + 3_600_000,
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

  it.each([
    ['a next line', '\u0085'],
    ['a vertical tab', '\v'],
    ['a form feed', '\f'],
  ])('treats %s as a line break', (_name, mark) => {
    expect(hasLineBreak(`a${mark}b`)).toBe(true);
    expect(toSingleLine(`a${mark}b`)).toBe('a b');
    expect(isPlaceDetailValid(`정${mark}문`)).toBe(false);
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
  const at = (departAt: number, extra: Partial<TaxiPost> = {}) => decideTaxiStatus(post({ departAt, ...extra }), NOW);

  it('is past only strictly after departAt', () => {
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

describe('decideStatusKind', () => {
  it.each([
    [{ isPast: false, isComplete: false }, 'recruiting'],
    [{ isPast: false, isComplete: true }, 'complete'],
    [{ isPast: true, isComplete: false }, 'past'],
    [{ isPast: true, isComplete: true }, 'past'],
  ] as const)('%j -> one kind, %s', (status, kind) => {
    expect(decideStatusKind(status)).toBe(kind);
  });
});

describe('toHeadcount', () => {
  it('counts the riders out of four', () => {
    expect(toHeadcount(post())).toBe('1/4명');
    expect(toHeadcount(post({ participantUids: ['a', 'b', 'c', 'd'] }))).toBe('4/4명');
  });
});

describe('places', () => {
  it('offers the served places in their order, then other last', () => {
    const choices = toPlaceChoices([
      { id: 'suwon-station', label: '수원역' },
      { id: 'hssc', label: '인사캠' },
    ]);
    expect(choices).toEqual([
      { group: 'suwon-station', label: '수원역' },
      { group: 'hssc', label: '인사캠' },
      { group: 'other', label: null },
    ]);
    expect(choices.at(-1)).toBe(OTHER_CHOICE);
  });

  it('offers other alone while the list is loading or after it failed', () => {
    expect(toPlaceChoices(undefined)).toEqual([OTHER_CHOICE]);
  });

  it.each([
    ['loading', { isError: false }],
    ['error', { isError: true }],
    ['ready', { data: [], isError: false }],
    ['ready', { data: [{ id: 'hssc', label: '인사캠' }], isError: true }],
  ])('reads the place list as %s from %j, never as a built-in list', (status, query) => {
    expect(toPlacesStatus(query)).toBe(status);
  });

  it('names a choice by its label, and other as 기타', () => {
    expect(toChoiceLabel({ group: 'hssc', label: '인사캠' })).toBe('인사캠');
    expect(toChoiceLabel(OTHER_CHOICE)).toBe('기타');
  });

  it.each([
    [{ group: 'hssc', label: '인사캠', detail: '정문' }, '인사캠 정문'],
    [{ group: 'hyehwa-station', label: '혜화역', detail: '4번 출구' }, '혜화역 4번 출구'],
    [{ group: 'suwon-station', label: '수원역', detail: '1번 출구' }, '수원역 1번 출구'],
    [{ group: 'other', label: null, detail: '편의점 앞' }, '편의점 앞'],
  ])('shows %j as %s', (place, expected) => {
    expect(toPlaceText(place)).toBe(expected);
  });

  it.each([
    ['empty', '', false],
    ['blank', '   ', false],
    ['one code point', '문', true],
    ['40 code points', '🚕'.repeat(40), true],
    ['41 code points', '가'.repeat(41), false],
    ['40 code points inside spaces', `  ${'가'.repeat(40)}  `, true],
    ['a line break', '정\n문', false],
  ])('a detail that is %s is valid: %s', (_name, detail, valid) => {
    expect(isPlaceDetailValid(detail)).toBe(valid);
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

  it('removes every participation button once departAt has passed', () => {
    const past = (uid: string) => decideTaxiAccess(post({ departAt: NOW - 1, participantUids: ['author', 'p'] }), uid, NOW);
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
    [kst(12, 22, 16, 20), '12/22(화) 16:20'],
    [kst(12, 23, 8, 30), '12/23(수) 08:30'],
    [kst(12, 24, 0, 0), '12/24(목) 00:00'],
    [kst(12, 24, 23, 50), '12/24(목) 23:50'],
  ])('formats %s as %s', (departAt, expected) => {
    expect(formatDepartAt(departAt)).toBe(expected);
  });
});

describe('refusal copy', () => {
  const CONTRACT_REASONS = [
    'sign-in required',
    'not-skku',
    'bad-input',
    'bad-place',
    'bad-note',
    'bad-depart-time',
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
    expect(toRefusalMessage({ code: 'permission-denied', message: reason }, null)).toMatch(/[가-힣]/);
  });

  it('has no copy the contract does not list', () => {
    expect(Object.keys(TAXI_REFUSAL_COPY).sort()).toEqual([...CONTRACT_REASONS].sort());
  });

  it('reads a reason behind a bracketed code prefix', () => {
    expect(refusalReasonOf({ message: '[functions/permission-denied] suspended' })).toBe('suspended');
  });

  it('shows the generic message for an unknown reason and the network message for a transport failure', () => {
    expect(toRefusalMessage({ code: 'permission-denied', message: 'a-new-reason' }, null)).toBe(TAXI_GENERIC_FAILURE);
    expect(toRefusalMessage(new Error('boom'), null)).toBe(TAXI_GENERIC_FAILURE);
    expect(toRefusalMessage(null, null)).toBe(TAXI_GENERIC_FAILURE);
    expect(toRefusalMessage({ code: 'functions/unavailable', message: 'unavailable' }, null)).toBe(TAXI_NETWORK_FAILURE);
    expect(toRefusalMessage({ code: 'deadline-exceeded', message: 'x' }, null)).toBe(TAXI_NETWORK_FAILURE);
  });

  it.each([
    ['reportTaxi', 'bad-note', '자세한 내용은 한 줄, 100자 이내로 적어 주세요'],
    ['createTaxiPost', 'bad-note', '특이사항은 한 줄, 100자 이내로 적어 주세요'],
    ['removeTaxiParticipant', 'not-participant', '이미 모집에서 나간 사람이에요'],
    ['leaveTaxiPost', 'not-participant', '참여 중인 모집이 아니에요'],
    ['addTaxiComment', 'not-participant', '참여 중인 모집이 아니에요'],
  ] as const)('words %s refused with %s as %s', (callable, reason, copy) => {
    expect(toRefusalMessage({ code: 'invalid-argument', message: reason }, callable)).toBe(copy);
  });

  it.each([
    ['a bare code', { code: 'unauthenticated', message: 'Unauthenticated' }],
    ['a prefixed code', { code: 'functions/unauthenticated', message: '[functions/unauthenticated] Unauthenticated' }],
  ])('asks for sign-in on an unauthenticated failure with %s', (_name, error) => {
    expect(toRefusalMessage(error, 'joinTaxiPost')).toBe('로그인이 필요해요');
  });

  it('knows an already-reported refusal', () => {
    expect(isAlreadyReported({ code: 'already-exists', message: 'already-reported' })).toBe(true);
    expect(isAlreadyReported({ code: 'already-exists', message: 'already-joined' })).toBe(false);
  });
});
