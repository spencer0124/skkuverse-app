import { describe, expect, it } from 'vitest';
import { markdownLinkAction } from './markdown-link.rules';
import {
  isMobileNumber,
  toContactSpans,
  toLinkContact,
  toListedRefs,
  toTextSegments,
} from './notice-contacts.rules';
import type { NoticeContact } from './notice-refs.types';

const phone = (value: string): NoticeContact => ({ kind: 'phone', value });
const email = (value: string): NoticeContact => ({ kind: 'email', value });

function matchedTexts(text: string, contacts: NoticeContact[]): string[] {
  return toContactSpans(text, contacts).map(({ start, end }) => text.slice(start, end));
}

describe('toContactSpans', () => {
  it.each<[string, string, NoticeContact[], string[]]>([
    ['the exact phone value', '문의: 02-760-1234', [phone('02-760-1234')], ['02-760-1234']],
    ['a close paren after the area code', '문의: 02)760-1234', [phone('02-760-1234')], ['02)760-1234']],
    ['dots', '문의: 02.760.1234', [phone('02-760-1234')], ['02.760.1234']],
    ['spaces', '문의: 02 760 1234', [phone('02-760-1234')], ['02 760 1234']],
    ['a wrapped area code', '문의: (02) 760-1234', [phone('02-760-1234')], ['02) 760-1234']],
    ['an en dash', '전 화 : 031\u2013299-4753', [phone('031-299-4753')], ['031\u2013299-4753']],
    ['no separator', '문의: 027601234', [phone('02-760-1234')], ['027601234']],
    ['a value sent with other separators', '문의: 02-760-1234', [phone('02.760.1234')], ['02-760-1234']],
    ['a value carrying words, exactly', '031) 290-5832 (내선) 문의', [phone('031) 290-5832 (내선)')], ['031) 290-5832 (내선)']],
    ['every occurrence', '02-760-1234 또는 02.760.1234', [phone('02-760-1234')], ['02-760-1234', '02.760.1234']],
    ['no match inside a longer digit run', '번호 02-760-12345', [phone('02-760-1234')], []],
    ['no match after a digit', '102-760-1234', [phone('02-760-1234')], []],
    ['no match across four separators', '02 - - 760-1234', [phone('02-760-1234')], []],
    ['no match across a letter', '02-760x1234', [phone('02-760-1234')], []],
    ['a short value only exactly', '내선 1234, 2026년 12 34', [phone('1234')], ['1234']],
    ['a short value never digits-only', '내선 12-34', [phone('1234')], []],
    ['a value the text lacks', '문의: 02-760-9999', [phone('02-760-1234')], []],
    ['the exact email', '메일 help@skku.edu 로', [email('help@skku.edu')], ['help@skku.edu']],
    ['an email in any case', '메일 Help@SKKU.edu', [email('help@skku.edu')], ['Help@SKKU.edu']],
    ['an email before a full stop', 'help@skku.edu.', [email('help@skku.edu')], ['help@skku.edu']],
    ['no email inside a longer address', 'xhelp@skku.edu', [email('help@skku.edu')], []],
    ['no email inside a longer domain', 'help@skku.edu.kr', [email('help@skku.edu')], []],
    ['an email whose dots are not wildcards', 'help@skkuxedu', [email('help@skku.edu')], []],
    [
      'the longer of two overlapping values',
      '02-760-1234',
      [phone('760-1234'), phone('02-760-1234')],
      ['02-760-1234'],
    ],
    [
      'phones and emails in text order',
      'help@skku.edu, 02-760-1234',
      [phone('02-760-1234'), email('help@skku.edu')],
      ['help@skku.edu', '02-760-1234'],
    ],
  ])('matches %s', (_case, text, contacts, expected) => {
    // Act & Assert
    expect(matchedTexts(text, contacts)).toEqual(expected);
  });

  it.each<[string, NoticeContact[]]>([
    ['first', [phone('02-760-1234'), phone('02.760.1234')]],
    ['last', [phone('02.760.1234'), phone('02-760-1234')]],
  ])('gives one range to the contact whose value is in the text exactly, listed %s', (_order, contacts) => {
    const spans = toContactSpans('문의: 02-760-1234', contacts);

    expect(spans.map(({ contact }) => contact)).toEqual([phone('02-760-1234')]);
  });
});

describe('toTextSegments', () => {
  it('splits the text around each contact and keeps every character', () => {
    // Arrange
    const contact = phone('02-760-1234');

    // Act
    const segments = toTextSegments('문의 02)760-1234 로', [contact]);

    // Assert
    expect(segments).toEqual([
      { kind: 'text', text: '문의 ' },
      { kind: 'contact', text: '02)760-1234', contact },
      { kind: 'text', text: ' 로' },
    ]);
  });

  it('is one text segment when nothing matches', () => {
    // Act & Assert
    expect(toTextSegments('문의 없음', [phone('02-760-1234')])).toEqual([{ kind: 'text', text: '문의 없음' }]);
  });
});

describe('toLinkContact', () => {
  const contacts = [phone('02-760-1234'), email('help@skku.edu')];

  it.each<[string, NoticeContact | null]>([
    ['mailto:help@skku.edu', email('help@skku.edu')],
    ['mailto:HELP@skku.edu?subject=x', email('help@skku.edu')],
    ['tel:027601234', phone('02-760-1234')],
    ['tel:02-760-1234', phone('02-760-1234')],
    ['mailto:other@skku.edu', null],
    ['tel:027609999', null],
    ['https://skku.edu', null],
  ])('reads %s as %o', (href, expected) => {
    // Act & Assert
    expect(toLinkContact(markdownLinkAction(href), contacts)).toEqual(expected);
  });
});

describe('isMobileNumber', () => {
  it.each<[string, boolean]>([
    ['010-1234-5678', true],
    ['010.1234.5678', true],
    ['+82-10-1234-5678', true],
    ['02-760-1234', false],
    ['031-290-0100', false],
    ['070-1234-5678', false],
  ])('reads %s as %s', (value, expected) => {
    // Act & Assert
    expect(isMobileNumber(value)).toBe(expected);
  });
});

describe('toListedRefs', () => {
  it('lists only the contacts the body does not show, never a mobile number, and keeps the rest of the refs', () => {
    // Arrange
    const refs = {
      attachments: [{ name: 'a.pdf', url: 'https://example.edu/a.pdf' }],
      links: [{ url: 'https://apply.example.edu', domain: 'apply.example.edu' }],
      phones: [{ value: '02-760-1234' }, { value: '031-290-5832' }, { value: '010-1234-5678' }, { value: '010-9999-0000' }],
      emails: [{ value: 'help@skku.edu' }, { value: 'poster@skku.edu' }],
    };
    const body = '문의: 02)760-1234, [메일](mailto:help@skku.edu), 담당 010-1234-5678';

    // Act
    const listed = toListedRefs(refs, body);

    // Assert
    expect(listed).toEqual({
      attachments: refs.attachments,
      links: refs.links,
      phones: [{ value: '031-290-5832' }],
      emails: [{ value: 'poster@skku.edu' }],
    });
  });

  it('lists every non-mobile contact when there is no body', () => {
    // Arrange
    const refs = { phones: [{ value: '02-760-1234' }, { value: '010-1234-5678' }], emails: [{ value: 'help@skku.edu' }] };

    // Act & Assert
    expect(toListedRefs(refs, null)).toEqual({
      phones: [{ value: '02-760-1234' }],
      emails: [{ value: 'help@skku.edu' }],
    });
  });
});
