import { describe, expect, it } from 'vitest';
import {
  TIME_SLOTS,
  formatMinute,
  isNoteValid,
  toDateChoices,
  toDefaultDraft,
  toDepartAt,
  toIssueMessage,
  validateDraft,
  type TaxiDraft,
} from './compose.rules';

const kst = (month: number, day: number, hour: number, minute: number) => Date.UTC(2026, month - 1, day, hour - 9, minute);
const NOW = kst(12, 22, 10, 7);

function draft(overrides: Partial<TaxiDraft> = {}): TaxiDraft {
  return {
    from: { group: 'hssc', detail: '정문' },
    to: { group: 'hyehwa-station', detail: '4번 출구' },
    dateKey: '2026-12-22',
    minute: 11 * 60,
    note: '',
    ...overrides,
  };
}

describe('time slots', () => {
  it('has 144 ten-minute steps from 00:00 to 23:50', () => {
    expect(TIME_SLOTS).toHaveLength(144);
    expect(formatMinute(TIME_SLOTS[0]!)).toBe('00:00');
    expect(formatMinute(TIME_SLOTS[TIME_SLOTS.length - 1]!)).toBe('23:50');
  });
});

describe('toDateChoices', () => {
  it('runs from today to today + 7 in KST, eight days', () => {
    const choices = toDateChoices(NOW);
    expect(choices).toHaveLength(8);
    expect(choices[0]).toMatchObject({ key: '2026-12-22', label: '12/22(화)' });
    expect(choices[7]).toMatchObject({ key: '2026-12-29', label: '12/29(화)' });
  });

  it('counts the KST day at an instant where UTC is still yesterday', () => {
    const choices = toDateChoices(kst(12, 23, 0, 5));
    expect(choices[0]?.key).toBe('2026-12-23');
    expect(choices[7]?.key).toBe('2026-12-30');
  });
});

describe('toDefaultDraft', () => {
  it('starts at the next ten-minute step', () => {
    expect(toDefaultDraft(NOW)).toMatchObject({ dateKey: '2026-12-22', minute: 10 * 60 + 10 });
  });

  it('preselects the campus to campus trip with both details empty', () => {
    expect(toDefaultDraft(NOW)).toMatchObject({ from: { group: 'hssc', detail: '' }, to: { group: 'nsc', detail: '' } });
  });

  it('stays on the step when now is on it', () => {
    expect(toDefaultDraft(kst(12, 22, 10, 10)).minute).toBe(10 * 60 + 10);
  });

  it('rolls the date when the next step is after midnight', () => {
    expect(toDefaultDraft(kst(12, 22, 23, 55))).toMatchObject({ dateKey: '2026-12-23', minute: 0 });
  });
});

describe('toDepartAt', () => {
  it('builds the KST instant on the chosen date as a multiple of 600000 ms', () => {
    const departAt = toDepartAt(draft());
    expect(departAt).toBe(kst(12, 22, 11, 0));
    expect(departAt % 600_000).toBe(0);
  });

  it('reads the date in KST where UTC is still the day before', () => {
    expect(toDepartAt(draft({ dateKey: '2026-12-23', minute: 0 }))).toBe(Date.UTC(2026, 11, 22, 15, 0));
    expect(toDepartAt(draft({ dateKey: '2026-12-23', minute: 23 * 60 + 50 }))).toBe(kst(12, 23, 23, 50));
  });
});

describe('isNoteValid', () => {
  it('allows empty, 100 code points, and refuses 101 or a line break', () => {
    expect(isNoteValid('')).toBe(true);
    expect(isNoteValid('🚕'.repeat(100))).toBe(true);
    expect(isNoteValid('🚕'.repeat(101))).toBe(false);
    expect(isNoteValid('a\nb')).toBe(false);
    expect(isNoteValid(`  ${'a'.repeat(100)}  `)).toBe(true);
  });
});

describe('validateDraft', () => {
  it('sends from and to as group and trimmed detail, and nothing of the old route or place', () => {
    const check = validateDraft(draft({ from: { group: 'other', detail: '  편의점 앞  ' }, note: ' 짐 많아요 ' }), NOW);
    expect(check).toEqual({
      ok: true,
      request: {
        from: { group: 'other', detail: '편의점 앞' },
        to: { group: 'hyehwa-station', detail: '4번 출구' },
        departAt: kst(12, 22, 11, 0),
        note: '짐 많아요',
      },
    });
  });

  it('accepts the same place on both sides', () => {
    expect(validateDraft(draft({ to: { group: 'hssc', detail: '정문' } }), NOW).ok).toBe(true);
  });

  it.each([
    ['an empty departure detail', draft({ from: { group: 'hssc', detail: '' } }), [{ field: 'from', reason: 'bad-place' }]],
    ['a blank arrival detail', draft({ to: { group: 'other', detail: '   ' } }), [{ field: 'to', reason: 'bad-place' }]],
    ['41 code points', draft({ to: { group: 'nsc', detail: '가'.repeat(41) } }), [{ field: 'to', reason: 'bad-place' }]],
    ['a line break', draft({ from: { group: 'nsc', detail: 'a\nb' } }), [{ field: 'from', reason: 'bad-place' }]],
    [
      'both details empty',
      draft({ from: { group: 'hssc', detail: '' }, to: { group: 'nsc', detail: '' } }),
      [
        { field: 'from', reason: 'bad-place' },
        { field: 'to', reason: 'bad-place' },
      ],
    ],
    ['a long note', draft({ note: 'a'.repeat(101) }), [{ field: 'note', reason: 'bad-note' }]],
    ['an unreachable date', draft({ dateKey: '2026-12-30' }), [{ field: 'when', reason: 'depart-too-far' }]],
    ['a past departure', draft({ minute: 9 * 60 }), [{ field: 'when', reason: 'depart-in-past' }]],
  ])('refuses %s, naming the field', (_name, input, issues) => {
    expect(validateDraft(input, NOW)).toEqual({ ok: false, issues });
  });

  it('accepts 40 code points of detail', () => {
    expect(validateDraft(draft({ from: { group: 'other', detail: '🚕'.repeat(40) } }), NOW).ok).toBe(true);
  });

  it.each([
    ['one ms before', -1, true],
    ['exactly at', 0, false],
    ['one ms after', 1, false],
  ])('at a clock %s the departure, accepts it: %s', (_name, offsetMs, ok) => {
    const departAt = kst(12, 22, 11, 0);
    const check = validateDraft(draft({ minute: 11 * 60 }), departAt + offsetMs);
    expect(check).toEqual(ok ? expect.objectContaining({ ok: true }) : { ok: false, issues: [{ field: 'when', reason: 'depart-in-past' }] });
  });

  it('accepts the last allowed minute', () => {
    expect(validateDraft(draft({ dateKey: '2026-12-29', minute: 23 * 60 + 50 }), NOW).ok).toBe(true);
  });
});

describe('toIssueMessage', () => {
  it('tells which place to fill in, and reuses the refusal copy elsewhere', () => {
    expect(toIssueMessage({ field: 'from', reason: 'bad-place' })).toBe('출발 장소를 입력해 주세요');
    expect(toIssueMessage({ field: 'to', reason: 'bad-place' })).toBe('도착 장소를 입력해 주세요');
    expect(toIssueMessage({ field: 'when', reason: 'depart-in-past' })).toBe('이미 지난 시간이에요. 출발 시각을 다시 선택해 주세요');
  });
});
