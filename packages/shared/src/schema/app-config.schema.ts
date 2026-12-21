import { z } from 'zod';
import type { ApiEnvelope } from '../api/types';
import { parsedBy, text, tolerantArray } from './tolerant';
import type { AppConfig } from './app-config.types';

export type { AppConfig, GamesConfig, MiniAppsConfig, PlatformConfig, WebConfig, WebviewConfig } from './app-config.types';

function section<S extends z.ZodRawShape>(shape: S) {
  return z
    .record(z.string(), z.unknown())
    .catch(() => ({}))
    .pipe(z.object(shape));
}

function httpsOriginOf(value: string): string | null {
  try {
    const { origin, protocol } = new URL(value);
    return protocol === 'https:' ? origin : null;
  } catch {
    return null;
  }
}

const httpsOrigin = parsedBy((value) => (typeof value === 'string' ? httpsOriginOf(value) : null));

const platform = (osFloor: RegExp) =>
  section({
    minVersion: text.catch('0.0.0'),
    updateUrl: text.nullable().catch(null),
    minOsVersion: z.string().regex(osFloor).nullable().catch(null),
  });

const registryId = z.string().regex(/^[a-z0-9-]+$/);

const originKey = z.string().refine((key) => httpsOriginOf(key) === key);

const originMap = (where: string) =>
  section({
    origins: z
      .record(z.string(), z.unknown())
      .transform((map): unknown[] => Object.entries(map))
      .pipe(tolerantArray(z.tuple([originKey, registryId]), where))
      .transform((entries) => Object.fromEntries(entries))
      .catch(() => ({})),
  });

export const appConfigSchema = section({
  ios: platform(/^\d+(\.\d+){0,2}$/),
  android: platform(/^\d+$/),
  webview: section({
    bridgeOrigins: tolerantArray(httpsOrigin, 'appConfig.webview.bridgeOrigins')
      .transform((origins) => [...new Set(origins)])
      .catch(() => []),
  }),
  web: section({ origin: httpsOrigin.nullable().catch(null) }),
  miniapps: originMap('appConfig.miniapps.origins'),
  games: originMap('appConfig.games.origins'),
}) satisfies z.ZodType<AppConfig>;

export function parseAppConfig(envelope: ApiEnvelope<unknown>): AppConfig {
  return appConfigSchema.parse(envelope.data);
}
