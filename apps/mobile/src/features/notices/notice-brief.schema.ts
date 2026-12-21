import { z } from 'zod';
import { tolerantArray } from '@skkuverse/shared';
import { BRIEF_LANGUAGES } from './notice-brief.constants';
import type { NoticeBriefAnswer } from './notice-brief.types';

const briefSchema = z.object({
  language: z.string().transform((language) => BRIEF_LANGUAGES.find((known) => known === language) ?? null),
  bullets: tolerantArray(z.object({ text: z.string() }), 'notices.detail.brief.bullets'),
  version: z.string(),
});

export const noticeBriefSchema = briefSchema
  .nullable()
  .catch(null)
  .transform(
    (brief): NoticeBriefAnswer | null =>
      brief && { noticeLanguage: brief.language, bullets: brief.bullets },
  );
