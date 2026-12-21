import {
  parseActionType,
  parseMiniAppTarget,
  toBrowserUrl,
  type ActionType,
  type PushPermissionStatus,
  type TranslationKey,
} from '@skkuverse/shared';
import type { MiniAppFeedEntry, MiniAppIndexEntry } from '../web.types';
import { isGameId } from '@/features/games/games.constants';
import { FEED_REFOCUS_FRESH_MS, FRESH_WINDOW_MS, toFeedRoute } from './feed.constants';
import type {
  MiniAppFeedAction,
  MiniAppFeedAge,
  MiniAppFeedPush,
  MiniAppFeedScreenRow,
  MiniAppFeedSectionCard,
} from './feed.types';

type Translate = (key: TranslationKey) => string;
type Template = (key: TranslationKey, ...args: (string | number)[]) => string;

export function toFeedAge(sentAtIso: string, nowMs: number): MiniAppFeedAge {
  const sentMs = Date.parse(sentAtIso);
  const elapsed = nowMs - sentMs;
  if (elapsed < 60_000) return { kind: 'justNow' };
  if (elapsed < 3_600_000) return { kind: 'minutes', value: Math.floor(elapsed / 60_000) };
  if (elapsed < 86_400_000) return { kind: 'hours', value: Math.floor(elapsed / 3_600_000) };
  const kst = new Date(sentMs + 9 * 3_600_000);
  return { kind: 'date', month: kst.getUTCMonth() + 1, day: kst.getUTCDate() };
}

export function toFeedAgeText(sentAtIso: string, nowMs: number, t: Translate, tpl: Template): string {
  const age = toFeedAge(sentAtIso, nowMs);
  switch (age.kind) {
    case 'justNow':
      return t('miniappFeed.justNow');
    case 'minutes':
      return tpl('miniappFeed.minutesAgo', String(age.value));
    case 'hours':
      return tpl('miniappFeed.hoursAgo', String(age.value));
    default:
      return `${age.month}/${age.day}`;
  }
}

export function toFreshRemainingMs(sentAtIso: string, nowMs: number, windowMs: number = FRESH_WINDOW_MS): number {
  const sentMs = Date.parse(sentAtIso);
  if (!Number.isFinite(sentMs) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, sentMs + windowMs - nowMs);
}

export function isFreshEntry(sentAtIso: string, nowMs: number, windowMs: number = FRESH_WINDOW_MS): boolean {
  return toFreshRemainingMs(sentAtIso, nowMs, windowMs) > 0;
}

export function toFreshEdge(sentAtIso: string | undefined, nowMs: number): number | null {
  const left = sentAtIso === undefined ? 0 : toFreshRemainingMs(sentAtIso, nowMs);
  return left > 0 ? nowMs + left : null;
}

export function isFeedRefetchDue(updatedAtMs: number, nowMs: number): boolean {
  return nowMs - updatedAtMs > FEED_REFOCUS_FRESH_MS;
}

export function toFeedPush(data: Record<string, unknown> | undefined): MiniAppFeedPush | null {
  if (data?.type !== 'miniapp' || typeof data.miniAppId !== 'string' || !data.miniAppId) return null;
  const entryId = typeof data.notificationId === 'string' && data.notificationId ? data.notificationId : null;
  return { miniAppId: data.miniAppId, entryId };
}

export function hasFeedEntry(entries: readonly MiniAppFeedEntry[] | undefined, entryId: string): boolean {
  return entries?.some((entry) => entry.id === entryId) ?? false;
}

const APP_NAMED_FEED_TITLES: Readonly<Record<string, TranslationKey>> = {
  'eskara-2026': 'eskaraPush.feedTitle',
};

function toAppNamedFeedTitle(miniAppId: string, t: Translate): string | undefined {
  const key = Object.hasOwn(APP_NAMED_FEED_TITLES, miniAppId) ? APP_NAMED_FEED_TITLES[miniAppId] : undefined;
  return key ? t(key) : undefined;
}

export function toFeedSectionTitle(miniAppId: string, sectionTitle: string | undefined, t: Translate): string {
  return toAppNamedFeedTitle(miniAppId, t) ?? sectionTitle ?? t('miniappFeed.title');
}

export function toFeedScreenTitle(
  miniAppId: string,
  index: readonly MiniAppIndexEntry[] | undefined,
  t: Translate,
): string {
  const named = toAppNamedFeedTitle(miniAppId, t);
  if (named) return named;
  const entry = index?.find((e) => e.id === miniAppId);
  const appName = entry?.shortName ?? entry?.name;
  return appName ? `${appName} ${t('miniappFeed.title')}` : t('miniappFeed.title');
}

const MALFORMED_ROUTE_RE = /\/\/|\\|[\s\u0000-\u001f\u007f]/;

function isWellShapedTrustedValue(actionType: Exclude<ActionType, 'unknown'>, value: string): boolean {
  if (actionType === 'route') return value.startsWith('/') && !MALFORMED_ROUTE_RE.test(value);
  if (actionType === 'webview' || actionType === 'external') return toBrowserUrl(value) !== null;
  if (actionType === 'miniapp') return !isGameId(parseMiniAppTarget(value)?.id ?? '');
  return true;
}

export function decideEntryAction(entry: MiniAppFeedEntry, miniAppId: string): MiniAppFeedAction {
  if (!entry.actionType || !entry.actionValue) return { kind: 'list' };
  if (entry.actionType === 'route' && entry.actionValue === toFeedRoute(miniAppId)) return { kind: 'list' };
  const actionType = parseActionType(entry.actionType);
  if (actionType === 'unknown' || !isWellShapedTrustedValue(actionType, entry.actionValue)) return { kind: 'list' };
  return { kind: 'action', actionType, actionValue: entry.actionValue };
}

export interface ToFeedScreenRowsInputs {
  miniAppId: string;
  now: number;
  t: Translate;
  tpl: Template;
}

export function toFeedScreenRows(
  entries: readonly MiniAppFeedEntry[],
  { miniAppId, now, t, tpl }: ToFeedScreenRowsInputs,
): MiniAppFeedScreenRow[] {
  return entries.map((entry) => {
    const action = decideEntryAction(entry, miniAppId);
    return {
      entry,
      timeText: toFeedAgeText(entry.sentAt, now, t, tpl),
      action: action.kind === 'action' ? action : null,
    };
  });
}

export function toFeedItemAction(actionType: Exclude<ActionType, 'unknown'>): 'miniapp' | 'route' | 'link' {
  if (actionType === 'miniapp' || actionType === 'route') return actionType;
  return 'link';
}

export interface DecideFeedCardInputs {
  miniAppId: string;
  title: string;
  miniAppSendsPush: boolean;
  deviceReceivesPush: boolean;
  permissionStatus: PushPermissionStatus;
  optimisticOptIn: boolean;
  latest: MiniAppFeedEntry | undefined;
  ageLabelNow: number;
  glowNow: number;
  t: Translate;
  tpl: Template;
}

export function decideFeedCard(inputs: DecideFeedCardInputs): MiniAppFeedSectionCard {
  const { miniAppId, title, miniAppSendsPush, deviceReceivesPush, permissionStatus, optimisticOptIn, latest } = inputs;
  const { ageLabelNow, glowNow, t, tpl } = inputs;
  const granted = permissionStatus === 'authorized' || permissionStatus === 'provisional';
  if (miniAppSendsPush && !(deviceReceivesPush || (granted && optimisticOptIn))) {
    const askTitle = t(granted ? 'miniappFeed.enableTitle' : 'miniappFeed.allowTitle');
    return { kind: 'askPush', title: askTitle, body: t('miniappFeed.allowBody'), a11yLabel: `${title}. ${askTitle}` };
  }
  if (!latest) {
    const body = t('miniappFeed.empty');
    return { kind: 'empty', body, a11yLabel: `${title}. ${body}` };
  }
  return {
    kind: 'latest',
    entryId: latest.id,
    title: latest.title,
    body: `${toFeedAgeText(latest.sentAt, ageLabelNow, t, tpl)} · ${latest.body}`,
    a11yLabel: `${title}. ${latest.title}. ${latest.body}`,
    fresh: isFreshEntry(latest.sentAt, glowNow),
    action: decideEntryAction(latest, miniAppId),
  };
}
