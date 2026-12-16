import { z } from 'zod';
import { tolerantArray } from '@skkuverse/shared';

export const releaseStartsSchema = tolerantArray(
  z.object({
    startedAt: z.number(),
    ota_id: z.string(),
    app_channel: z.string(),
    app_version: z.string(),
  }),
  'diagnostics.releases',
);

export const sentKeysSchema = tolerantArray(z.string(), 'diagnostics.sent');
