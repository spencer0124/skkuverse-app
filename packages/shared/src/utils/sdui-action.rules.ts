import { asMember } from './allowlist';

const WIRE_ACTION_TYPES = [
  'content',
  'route',
  'webview',
  'external',
  'miniapp',
  'map',
] as const;

export type ActionType = (typeof WIRE_ACTION_TYPES)[number] | 'unknown';

export function parseActionType(raw: unknown): ActionType {
  if (raw === 'url') return 'external';
  return asMember(raw, WIRE_ACTION_TYPES) ?? 'unknown';
}

export const NAVIGABLE_ACTION_TYPES = ['route', 'webview', 'external'] as const;

export type NavigableActionType = (typeof NAVIGABLE_ACTION_TYPES)[number];
