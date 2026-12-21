import type { WebToAppMessage } from '@skkuverse/bridge';
import { NOTIFY_METHODS, type MiniappNotifyMethod } from '@skkuverse/miniapp/protocol';

export type WebMessageType = WebToAppMessage['type'];

export const FIRST_PARTY_CAPABILITIES: readonly WebMessageType[] = [
  'web:open-url',
  'web:map-select',
  'web:action',
  'web:haptic',
];

const NONE: readonly WebMessageType[] = [];
const NO_METHODS: readonly MiniappNotifyMethod[] = [];

export function bridgedOrigin(
  pageUrl: string | undefined,
  allowedOrigins: readonly string[],
): string | null {
  if (!pageUrl || allowedOrigins.length === 0) return null;
  let origin: string;
  try {
    origin = new URL(pageUrl).origin;
  } catch {
    return null;
  }
  // An opaque origin (data:, a sandboxed frame) reads as the string "null"; never match it.
  if (origin === 'null') return null;
  return allowedOrigins.includes(origin) ? origin : null;
}

export function resolveWebviewCapabilities(
  pageUrl: string | undefined,
  allowedOrigins: readonly string[],
  miniAppOrigins: Readonly<Record<string, string>>,
): readonly WebMessageType[] {
  const origin = bridgedOrigin(pageUrl, allowedOrigins);
  return origin && miniAppOrigins[origin] === undefined ? FIRST_PARTY_CAPABILITIES : NONE;
}

export function resolveMiniAppCapabilities(
  pageUrl: string | undefined,
  allowedOrigins: readonly string[],
  miniAppOrigins: Readonly<Record<string, string>>,
  miniAppId: string | undefined,
): readonly MiniappNotifyMethod[] {
  const origin = bridgedOrigin(pageUrl, allowedOrigins);
  return origin && miniAppId && miniAppOrigins[origin] === miniAppId ? NOTIFY_METHODS : NO_METHODS;
}
