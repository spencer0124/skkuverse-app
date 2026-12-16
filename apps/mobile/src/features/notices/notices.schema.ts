// CONTRACT(skkuverse-server): skkuverse-server/src/notices/ writes these shapes; only a field the screen
// cannot render without is required, and every other field keeps its default.
import { z } from 'zod';
import { openUnionArray, parsedBy, text, tolerantArray } from '@skkuverse/shared';
import { noticeAudienceSchema } from './notice-audience.schema';
import { noticeBriefSchema } from './notice-brief.schema';
import { noticeRefsSchema } from './notice-refs.schema';
import { noticeScheduleSchema } from './notice-schedule.schema';
import { isNoticeShareUrl } from './notice-share.rules';
import type { NoticeAttachment, NoticeCopy, NoticeDetail, NoticeListItem, NoticePage, NoticeTab, NoticeTabsConfig, PickerTabConfig, TabSource } from './notices.types';

const str = (fallback = '') => z.string().catch(fallback);
const nullableStr = z.string().nullable().catch(null);
const num = (fallback: number) => z.number().catch(fallback);
const bool = (fallback: boolean) => z.boolean().catch(fallback);

// WHY: some sources send "YYYY-MM-DD HH:MM"; the first ten characters are the contract's date.
const postingDate = str().transform((date) => date.slice(0, 10));

// WHY: a missing or non-list field reads as an empty list.
const listOrEmpty = parsedBy((raw) => (Array.isArray(raw) ? raw : []));

function anyObject<S extends z.ZodObject>(shape: S) {
  return shape.catch(() => shape.parse({}));
}

// WHY: the thumbnail is decoration, so a malformed image reads as none instead of dropping its row.
const noticeImageSchema = z.object({ url: text, referer: text }).nullable().catch(null);

const listItemSchema = z
  .object({
    sourceId: z.string(),
    articleNo: z.number(),
    title: z.string(),
    listTitle: nullableStr,
    department: nullableStr,
    date: postingDate,
    views: num(0),
    image: noticeImageSchema,
  })
  .transform((item): NoticeListItem => item);

function noticePageSchemaFor(where: string) {
  return z
    .object({
      notices: listOrEmpty.pipe(tolerantArray(listItemSchema, where)),
      nextCursor: nullableStr,
      hasMore: bool(false),
    })
    .transform((page): NoticePage => page);
}

export const noticePageSchema = noticePageSchemaFor('notices.page');

// WHY: the drop reporter keeps one breadcrumb per name per process, so a shared
// name would let a drop in one list hide every later drop in the other.
export const multiSourceNoticePageSchema = noticePageSchemaFor('notices.multiPage');

const attachmentSchema = anyObject(z.object({ name: str(), url: str() })).transform(
  (attachment): NoticeAttachment => attachment,
);

// WHY: a copy without a board name or a url has nothing to show or open, so it drops alone.
const alsoPostedOnSchema = z
  .object({
    sourceId: z.string(),
    articleNo: z.number(),
    sourceName: z.string(),
    date: z.string(),
    sourceUrl: z.string(),
  })
  .transform((copy): NoticeCopy => copy);

export const noticeDetailSchema = z
  .object({
    sourceId: z.string(),
    articleNo: z.number(),
    title: str(),
    department: nullableStr,
    date: postingDate,
    sourceUrl: str(),
    isEdited: bool(false),
    contentMarkdown: nullableStr,
    attachments: listOrEmpty.pipe(tolerantArray(attachmentSchema, 'notices.detail.attachments')),
    schedule: noticeScheduleSchema,
    brief: noticeBriefSchema,
    audience: noticeAudienceSchema,
    refs: noticeRefsSchema,
    alsoPostedOn: listOrEmpty.pipe(tolerantArray(alsoPostedOnSchema, 'notices.detail.alsoPostedOn')),
    shareUrl: z.string().refine(isNoticeShareUrl).nullable().catch(null),
  })
  .transform((detail): NoticeDetail => detail);

const tabSourceSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    campus: nullableStr,
    college: nullableStr,
    // WHY: true when absent, so a server from before the field renders no dept as unsupported.
    noticeAvailable: bool(true),
    // WHY: any non-empty key; display copy is the server's excludeReasonText (hasBundledExcludeReasonCopy).
    excludeReason: z.string().min(1).nullable().catch(null),
    excludeReasonText: nullableStr,
  })
  .transform((source): TabSource => source);

const campusDefaultIdsSchema = anyObject(z.object({ hssc: listOrEmpty, nsc: listOrEmpty }));

const pickerConfigSchema = anyObject(
  z.object({
    sources: listOrEmpty.pipe(tolerantArray(tabSourceSchema, 'notices.tabs.sources')),
    maxSelection: num(5),
    defaultIds: listOrEmpty,
    campusDefaultIds: campusDefaultIdsSchema,
  }),
).transform(({ sources, maxSelection, defaultIds, campusDefaultIds }): PickerTabConfig => {
  // WHY: ids are kept only when the picker lists them, so a stale config cannot seed a ghost id.
  const validIds = new Set(sources.map((source) => source.id));
  const known = (ids: unknown[]): string[] =>
    ids.filter((id): id is string => typeof id === 'string' && validIds.has(id));
  return {
    sources,
    maxSelection,
    defaultIds: known(defaultIds),
    campusDefaultIds: { hssc: known(campusDefaultIds.hssc), nsc: known(campusDefaultIds.nsc) },
  };
});

const fixedConfigSchema = anyObject(z.object({ sourceId: str(), name: str(), campus: str('both') }));

/** WHY: a tab of a mode this build does not know is left out. */
export const noticeTabsSchema = z
  .object({
    schemaVersion: num(1),
    tabs: listOrEmpty.pipe(
      openUnionArray(
        'tabMode',
        {
          picker: z
            .object({ key: text, label: str(), picker: pickerConfigSchema })
            .transform(({ key, label, picker }): NoticeTab => ({ key, label, tabMode: 'picker', picker })),
          fixed: z
            .object({ key: text, label: str(), fixed: fixedConfigSchema })
            .transform(({ key, label, fixed }): NoticeTab => ({ key, label, tabMode: 'fixed', fixed })),
        },
        'notices.tabs',
      ),
    ),
  })
  .transform((config): NoticeTabsConfig => config);
