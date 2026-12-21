import { z } from 'zod';
import { text } from './tolerant';
import type { Logo } from './logo.types';

export type { Logo } from './logo.types';

const HTTP_URL = /^https?:\/\//;

export const logoSchema = z.union([
  z
    .object({ kind: z.literal('remote'), uri: z.string().regex(HTTP_URL) })
    .transform(({ uri }) => ({ kind: 'remote', uri }) satisfies Logo),
  z
    .object({ kind: z.literal('emoji'), emoji: text })
    .transform(({ emoji }) => ({ kind: 'emoji', emoji }) satisfies Logo),
]);
