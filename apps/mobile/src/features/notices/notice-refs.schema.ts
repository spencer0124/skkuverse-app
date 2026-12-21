import { z } from 'zod';
import { optionalText, text, tolerantArray } from '@skkuverse/shared';
import { hasNoticeRefs } from './notice-refs.rules';
import type { NoticeRefLink, NoticeRefLinkPreview, NoticeRefs } from './notice-refs.types';

const linkPreviewSchema = z
  .object({ title: text, siteName: optionalText })
  .transform(({ title, siteName }): NoticeRefLinkPreview => ({ title, siteName: siteName ?? null }))
  .nullish()
  .catch(null)
  .transform((preview) => preview ?? null);

const refsSchema = z.object({
  links: tolerantArray(
    z
      .object({ url: text, domain: text, preview: linkPreviewSchema })
      .transform(({ url, domain, preview }): NoticeRefLink => ({ rawUrl: url, domain, preview })),
    'notices.detail.refs.links',
  ),
  phones: tolerantArray(z.object({ value: text }), 'notices.detail.refs.phones'),
  emails: tolerantArray(z.object({ value: text }), 'notices.detail.refs.emails'),
});

export const noticeRefsSchema = refsSchema
  .nullable()
  .catch(null)
  .transform((refs): NoticeRefs | null => (refs !== null && hasNoticeRefs(refs) ? refs : null));
