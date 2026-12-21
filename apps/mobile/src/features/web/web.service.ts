import { router } from 'expo-router';
import {
  gameIdForUrl,
  getGameOrigins,
  getMiniAppOrigins,
  miniAppTargetForUrl,
  parseIncomingLink,
  parseMapPlaceRef,
  parseMiniAppTarget,
  type ActionType,
  type MapPlaceRef,
  type MiniAppTarget,
  queryClient,
} from '@skkuverse/shared';
import { isGameId, type GameId } from '@/features/games/games.constants';
import { resolveGameForOpen } from '@/features/games/games.service';
import { resolveWebAction } from './web-action.rules';
import type { PageOrigin } from '@/features/map/sheet-stack.types';
import { withEntrySource, type EntrySource } from '@/platform/analytics.rules';
import { handsOffToOs, isAppLinkUrl } from '@/platform/app-link.rules';
import { logHandledError } from '@/platform/crashlytics';
import { devLog } from '@/platform/dev-log';
import { openExternalUrl } from '@/platform/handoff';
import { DECLARED_APP_PACKAGES, DECLARED_APP_SCHEMES } from '../../../config/external-apps';
import {
  decideMiniAppNavigation,
  decideNavigation,
  isOpenableUrl,
  schemeOf,
  type NavDecision,
  type NavRequest,
} from './navigation.rules';
import { miniAppDetailQueryOptions } from './web.client';
import { miniAppLinkQueue, unopenableGameSignal } from './web.store';
import { normalizeWebUrl } from './web-url.rules';

export type MapPlaceOpener = (ref: MapPlaceRef, source?: EntrySource, origin?: PageOrigin) => void;

let mapPlaceOpener: MapPlaceOpener = (ref) => {
  if (__DEV__) console.warn('[sdui] map action before a map place opener was registered:', ref);
  logHandledError('web/map-opener-missing', new Error(`map action before the opener was registered: ${ref.placeId}`));
};

export function registerMapPlaceOpener(opener: MapPlaceOpener): void {
  mapPlaceOpener = opener;
}

export function openMapPlace(ref: MapPlaceRef, source?: EntrySource, origin?: PageOrigin): void {
  mapPlaceOpener(ref, source, origin);
}

export { miniAppLinkQueue as pendingMiniAppLink, sduiActionQueue as pendingSduiAction } from './web.store';

export const unopenableGameTap = {
  subscribe: (cb: () => void) => unopenableGameSignal.subscribe(cb),
};

type WhenUnopenable = 'home' | 'stay';

const DOUBLE_TAP_GUARD_MS = 800;

const opening = new Set<GameId>();

export function resetGameOpens(): void {
  opening.clear();
}

async function openGame(
  id: GameId,
  source: EntrySource,
  whenUnopenable: WhenUnopenable,
  stillWanted: () => boolean = () => true,
): Promise<void> {
  if (opening.has(id)) {
    devLog('game.open.dropped', { id, why: 'in flight' });
    return;
  }
  opening.add(id);
  let pushed = false;
  try {
    const { exposure, page } = await resolveGameForOpen(id);
    if (!stillWanted()) return;
    if (page === null) {
      devLog('game.unopenable', { id, why: exposure.kind === 'hosted' ? 'off-origin' : exposure.kind, whenUnopenable });
      if (whenUnopenable === 'home') router.dismissTo('/(tabs)/home' as never);
      else unopenableGameSignal.raise();
      return;
    }
    router.push({ pathname: '/games/[id]', params: { id, source } } as never);
    pushed = true;
  } finally {
    if (pushed) setTimeout(() => opening.delete(id), DOUBLE_TAP_GUARD_MS);
    else opening.delete(id);
  }
}

const logOpenFailure = (e: unknown): void => logHandledError('games/open', e);

export function openMiniAppById(id: string, path?: string, source: EntrySource = 'other'): void {
  if (isGameId(id)) {
    openGame(id, source, 'stay').catch(logOpenFailure);
    return;
  }
  router.push({
    pathname: '/mini-app',
    params: path ? { id, path, source } : { id, source },
  } as never);
}

export function openMiniAppTarget(target: MiniAppTarget, source?: EntrySource): void {
  openMiniAppById(target.id, target.path, source);
}

const LINK_LANDING_PATH = '/home';

function linkStillWanted(atConsume: string, now: string): boolean {
  const reachedLinkLanding = now === LINK_LANDING_PATH;
  const userStayed = now === atConsume;
  return reachedLinkLanding || userStayed;
}

function afterLandingFrame(open: () => void): void {
  requestAnimationFrame(open);
}

function refreshDetailBeforeShellPinsStartUrl(id: string): Promise<unknown> {
  const options = miniAppDetailQueryOptions(id);
  return queryClient.query({ ...options, staleTime: 0 }).catch((error: unknown) => {
    if (queryClient.getQueryData(options.queryKey) === undefined) throw error;
  });
}

export function openPendingMiniAppLink(currentPath: () => string): void {
  const link = miniAppLinkQueue.consume();
  if (!link) return;
  const atConsume = currentPath();
  const stillWanted = (): boolean => {
    const now = currentPath();
    if (linkStillWanted(atConsume, now)) return true;
    devLog('pendingMiniApp.left', { id: link.id, at: now });
    return false;
  };
  if (isGameId(link.id)) {
    const { id } = link;
    afterLandingFrame(() => {
      openGame(id, link.via ?? 'deeplink', 'home', stillWanted).catch(logOpenFailure);
    });
    return;
  }
  void refreshDetailBeforeShellPinsStartUrl(link.id)
    .then(() => {
      afterLandingFrame(() => {
        if (stillWanted()) openMiniAppById(link.id, link.path, link.via ?? 'deeplink');
      });
    })
    .catch(() => {
      devLog('pendingMiniApp.unresolved', { id: link.id });
    });
}

const DECLARED_APPS = { schemes: DECLARED_APP_SCHEMES, packages: DECLARED_APP_PACKAGES };

export interface OpenWebViewParams {
  url: string;
  title?: string;
  source?: EntrySource;
}

export function leavesApp(url: string): boolean {
  const { url: normalized, isWeb } = normalizeWebUrl(url);
  return !isWeb || isAppLinkUrl(normalized);
}

export function openWebView({ url, title, source }: OpenWebViewParams): void {
  const { url: normalized, isWeb } = normalizeWebUrl(url);
  if (leavesApp(url)) {
    void openExternalUrl(isWeb ? normalized : (url ?? '').trim()).catch(() => {});
    return;
  }
  const gameId = gameIdForUrl(normalized, getGameOrigins());
  if (gameId !== null) {
    if (isGameId(gameId)) openGame(gameId, source ?? 'other', 'stay').catch(logOpenFailure);
    else {
      devLog('game.unopenable', { id: gameId, why: 'no first-party config', whenUnopenable: 'stay' });
      unopenableGameSignal.raise();
    }
    return;
  }
  const target = miniAppTargetForUrl(normalized, getMiniAppOrigins());
  if (target) {
    openMiniAppTarget(target, source);
    return;
  }
  router.push({
    pathname: '/webview',
    params: { url: normalized, title: title ?? '' },
  } as never);
}

export function handOffAppLinks(request: NavRequest): boolean {
  return handOff(request, decideNavigation(request, DECLARED_APPS));
}

export function handOffMiniAppLinks(request: NavRequest, ownOrigins: readonly string[]): boolean {
  return handOff(request, decideMiniAppNavigation(request, DECLARED_APPS, ownOrigins));
}

function handOff(request: NavRequest, decision: NavDecision): boolean {
  if (handsOffToOs(request)) {
    void openExternalUrl(request.url).catch(() => {});
    return false;
  }
  if (decision.kind === 'load') return true;
  if (decision.kind === 'open') {
    const { url, fallback } = decision;
    void openExternalUrl(url)
      .catch(() => (fallback ? openExternalUrl(fallback) : undefined))
      .catch(() => {});
  }
  return false;
}

export interface ExternalTarget {
  url: string;
  appUrl?: string;
}

function allowedApp(appUrl: string, appSchemes: readonly string[]): boolean {
  const scheme = schemeOf(appUrl);
  return !!scheme && appSchemes.includes(scheme);
}

/**
 * Only `canOpenURL` is gated by declared schemes (iOS, Android 11+), so the app scheme
 * is opened outright and a rejection falls back to `url`.
 */
export async function openAppFirst(
  { url, appUrl }: ExternalTarget,
  open: (url: string) => Promise<unknown>,
  appSchemes: readonly string[],
): Promise<void> {
  if (!isOpenableUrl(url, appSchemes)) {
    logHandledError('web/open-url-refused', new Error(`refused scheme: ${schemeOf(url) ?? 'none'}`));
    return;
  }
  if (appUrl && allowedApp(appUrl, appSchemes)) {
    try {
      await open(appUrl);
      return;
    } catch {
    }
  }
  await open(url).catch(() => {});
}

export function performWebAction(actionType: string, actionValue: string, source?: EntrySource): void {
  const action = resolveWebAction(actionType, actionValue);
  if (!action) {
    if (__DEV__) console.debug('[webview] web:action refused:', actionType, actionValue);
    return;
  }
  handleSduiAction({ ...action, source });
}

interface SduiAction {
  actionType: ActionType;
  actionValue: string;
  webviewTitle?: string;
  webviewColor?: string;
  source?: EntrySource;
  origin?: PageOrigin;
}

export function handleSduiAction({
  actionType,
  actionValue,
  webviewTitle,
  source,
  origin,
}: SduiAction): void {
  switch (actionType) {
    case 'route': {
      // `router.push('/')` leaves a titleless index entry in the root Stack; dismissTo pops to
      // home when it is in history, else navigates, since v4 dropped navigate's smart behavior (expo/expo#35212).
      if (actionValue === '/') {
        router.dismissTo('/(tabs)/home' as never);
        break;
      }
      const link = parseIncomingLink(actionValue);
      if (link.pathname === '/map') {
        const ref = parseMapPlaceRef(link.params.get('place'));
        if (ref) mapPlaceOpener(ref, source, origin);
        else if (__DEV__) console.debug('[sdui] map route with no valid place ignored:', actionValue);
        break;
      }
      router.push((source ? withEntrySource(actionValue, source) : actionValue) as never);
      break;
    }

    case 'webview':
    case 'external':
      openWebView({ url: actionValue, title: webviewTitle, source });
      break;

    case 'miniapp': {
      const target = parseMiniAppTarget(actionValue);
      if (target) {
        openMiniAppTarget(target, source);
      } else if (__DEV__) {
        console.debug('[sdui] miniapp action with no valid target ignored:', actionValue);
      }
      break;
    }

    case 'map': {
      const ref = parseMapPlaceRef(actionValue);
      if (ref) {
        mapPlaceOpener(ref, source, origin);
      } else if (__DEV__) {
        console.debug('[sdui] map action with no valid place ignored:', actionValue);
      }
      break;
    }

    case 'content':
    case 'unknown':
      if (__DEV__) {
        console.debug('[sdui] non-navigable action type ignored:', actionType);
      }
      break;

    default: {
      const _exhaustive: never = actionType;
      return _exhaustive;
    }
  }
}
