import { z } from 'zod';
import { DEFAULT_SHELL, mergeShell, parseShellFields } from '@skkuverse/miniapp/protocol';
import { logoSchema, optionalText, parsedBy, text, tolerantArray } from '@skkuverse/shared';
import type {
  MiniAppDetail,
  MiniAppFeedEntry,
  MiniAppIndex,
  MiniAppIndexEntry,
  MiniAppLink,
  MiniAppNoticeBanner,
  MiniAppShell,
} from './web.types';

const DEFAULT_REGISTRY_VERSION = 1;

const slug = text.regex(/^[a-z0-9-]+$/);
const httpUrl = z.string().regex(/^https?:\/\//);
const optionalLogo = logoSchema.nullable().catch(null);
const listOrEmpty = parsedBy((raw) => (Array.isArray(raw) ? raw : []));

const indexEntrySchema = z
  .object({
    position: z.number(),
    entry: z.object({
      id: slug,
      name: text,
      shortName: optionalText,
      order: z.unknown(),
      homeLogo: optionalLogo,
      shellLogo: optionalLogo,
      hidden: z.literal(true).optional().catch(undefined),
    }),
  })
  .transform(
    ({ position, entry: { id, name, shortName, order, homeLogo, shellLogo, hidden } }) =>
      ({
        id,
        name,
        shortName,
        order: typeof order === 'number' ? order : position,
        homeLogo,
        shellLogo,
        ...(hidden ? { hidden } : {}),
      }) satisfies MiniAppIndexEntry,
  );

function withPositions(raw: unknown): unknown[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.map((entry: unknown, position) => ({ position, entry }));
}

export const miniAppIndexSchema = z.object({
  version: z.number().catch(DEFAULT_REGISTRY_VERSION),
  miniApps: parsedBy(withPositions)
    .pipe(tolerantArray(indexEntrySchema, 'miniapps.index'))
    .transform((entries) => entries.sort((a, b) => a.order - b.order)),
}) satisfies z.ZodType<MiniAppIndex>;

const linkSchema = z.object({ url: httpUrl, label: optionalText }) satisfies z.ZodType<MiniAppLink>;

const noticeBannerSchema = z.object({ title: text, subtitle: text }) satisfies z.ZodType<MiniAppNoticeBanner>;

function toShell(raw: unknown): MiniAppShell {
  const renamed = typeof raw === 'object' && raw !== null && 'bar' in raw && raw.bar === 'hide' ? { ...raw, bar: 'none' } : raw;
  return mergeShell(DEFAULT_SHELL, parseShellFields(renamed));
}

export const miniAppDetailSchema = z.object({
  version: z.number().catch(DEFAULT_REGISTRY_VERSION),
  id: slug,
  startUrl: httpUrl,
  verified: z.boolean().catch(false),
  description: optionalText,
  relatedLinks: listOrEmpty.pipe(tolerantArray(linkSchema, 'miniapps.detail.relatedLinks')),
  noticeBanner: noticeBannerSchema.optional().catch(undefined),
  shell: parsedBy(toShell),
}) satisfies z.ZodType<MiniAppDetail>;

const feedEntrySchema = z.object({
  id: text,
  title: text,
  body: text,
  sentAt: text.refine((value) => !Number.isNaN(Date.parse(value))),
  actionType: optionalText,
  actionValue: optionalText,
}) satisfies z.ZodType<MiniAppFeedEntry>;

export const miniAppFeedSchema = listOrEmpty.pipe(tolerantArray(feedEntrySchema, 'miniapps.feed'));
