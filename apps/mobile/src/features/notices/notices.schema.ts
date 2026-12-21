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

const postingDateOnly = str().transform((date) => date.slice(0, 10));

const listOrEmpty = parsedBy((raw) => (Array.isArray(raw) ? raw : []));

function anyObject<S extends z.ZodObject>(shape: S) {
  return shape.catch(() => shape.parse({}));
}

const noticeImageSchema = z.object({ url: text, referer: text }).nullable().catch(null);

const listItemSchema = z
  .object({
    sourceId: z.string(),
    articleNo: z.number(),
    title: z.string(),
    listTitle: nullableStr,
    department: nullableStr,
    date: postingDateOnly,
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

export const multiSourceNoticePageSchema = noticePageSchemaFor('notices.multiPage');

const attachmentSchema = anyObject(z.object({ name: str(), url: str() })).transform(
  (attachment): NoticeAttachment => attachment,
);

const alsoPostedOnSchema = z
  .object({
    sourceId: z.string(),
    articleNo: z.number(),
    sourceName: z.string(),
    date: z.string(),
    sourceUrl: z.string(),
  })
  .transform(({ date, ...copy }): NoticeCopy => ({ ...copy, rawPostedAt: date }));

export const noticeDetailSchema = z
  .object({
    sourceId: z.string(),
    articleNo: z.number(),
    title: str(),
    department: nullableStr,
    date: postingDateOnly,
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
    noticeAvailable: bool(true),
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
