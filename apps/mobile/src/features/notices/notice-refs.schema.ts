import { z } from 'zod';
import { optionalText, text, tolerantArray } from '@skkuverse/shared';
import { hasNoticeRefs } from './notice-refs.rules';
import type { NoticeRefLinkPreview, NoticeRefs } from './notice-refs.types';

/** WHY: a preview only dresses a link up, so a missing, null or unreadable one reads as none and keeps the link. */
const linkPreviewSchema = z
  .object({ title: text, siteName: optionalText })
  .transform(({ title, siteName }): NoticeRefLinkPreview => ({ title, siteName: siteName ?? null }))
  .nullish()
  .catch(null)
  .transform((preview) => preview ?? null);

const refsSchema = z.object({
  links: tolerantArray(
    z.object({ url: text, domain: text, preview: linkPreviewSchema }),
    'notices.detail.refs.links',
  ),
  phones: tolerantArray(z.object({ value: text }), 'notices.detail.refs.phones'),
  emails: tolerantArray(z.object({ value: text }), 'notices.detail.refs.emails'),
});

/** WHY: a missing, null or unreadable block reads as none and never fails the notice. */
export const noticeRefsSchema = refsSchema
  .nullable()
  .catch(null)
  .transform((refs): NoticeRefs | null => (refs !== null && hasNoticeRefs(refs) ? refs : null));
