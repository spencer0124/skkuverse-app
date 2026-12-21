import { z } from 'zod';
import { text, tolerantArray } from '@skkuverse/shared/schema';
import type { GameRegistryEntry } from './games.types';

const slug = text.regex(/^[a-z0-9-]+$/);
const httpsUrl = z.string().regex(/^https:\/\//);

export const gameEntrySchema = z.object({
  id: slug,
  entryUrl: httpsUrl.nullable().catch(null),
  enabled: z.boolean().catch(false),
  minHostProtocol: z.number().int().min(1).nullable().catch(null),
}) satisfies z.ZodType<GameRegistryEntry>;

export const gameIndexSchema = z.object({
  games: tolerantArray(gameEntrySchema, 'games.index'),
});
