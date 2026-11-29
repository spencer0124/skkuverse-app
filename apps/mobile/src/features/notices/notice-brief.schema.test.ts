import { describe, expect, it } from 'vitest';
import { noticeDetailSchema } from './notices.schema';

const base = {
  sourceId: 'skku-main',
  articleNo: 1,
  title: 't',
  department: null,
  date: '2026-11-26',
  views: 0,
  sourceUrl: 'https://example.edu/1',
  isEdited: false,
  contentMarkdown: null,
  attachments: [],
};

describe('noticeDetailSchema brief', () => {
  it('reads the language and the text of each bullet, and leaves the version and any unknown field', () => {
    // Act
    const detail = noticeDetailSchema.parse({
      ...base,
      brief: { language: 'en', bullets: [{ text: 'Apply by Friday.', extra: 1 }], version: 'brief-2', future: true },
    });

    // Assert
    expect(detail.brief).toEqual({ language: 'en', bullets: [{ text: 'Apply by Friday.' }] });
  });

  it('reads a language this build does not know as none, and keeps the bullets', () => {
    // Act
    const detail = noticeDetailSchema.parse({ ...base, brief: { language: 'ja', bullets: [{ text: 'a' }], version: 'brief-2' } });

    // Assert
    expect(detail.brief).toEqual({ language: null, bullets: [{ text: 'a' }] });
  });

  it('reads a null brief, a missing one and a malformed one as no brief', () => {
    // Act & Assert
    expect(noticeDetailSchema.parse({ ...base, brief: null }).brief).toBeNull();
    expect(noticeDetailSchema.parse(base).brief).toBeNull();
    expect(noticeDetailSchema.parse({ ...base, brief: 'text' }).brief).toBeNull();
    expect(noticeDetailSchema.parse({ ...base, brief: { language: 'ko', bullets: 'x', version: 'brief-2' } }).brief).toBeNull();
    expect(noticeDetailSchema.parse({ ...base, brief: { bullets: [{ text: 'a' }], version: 'brief-2' } }).brief).toBeNull();
    expect(noticeDetailSchema.parse({ ...base, brief: { language: 'ko', bullets: [{ text: 'a' }] } }).brief).toBeNull();
  });

  it('drops a bullet it cannot read and keeps the rest, never failing the notice', () => {
    // Act
    const detail = noticeDetailSchema.parse({
      ...base,
      brief: { language: 'ko', bullets: [{ text: 'a' }, 'plain', { text: 7 }, { text: 'b' }], version: 'brief-2' },
    });

    // Assert
    expect(detail.brief).toEqual({ language: 'ko', bullets: [{ text: 'a' }, { text: 'b' }] });
  });
});
