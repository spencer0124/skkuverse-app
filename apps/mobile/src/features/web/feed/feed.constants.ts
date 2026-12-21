export const FRESH_WINDOW_MS = 15 * 60_000;

export const FEED_LABEL_TICK_MS = 30_000;

export const FEED_HOME_REFETCH_MS = 30_000;
export const FEED_SCREEN_REFETCH_MS = 15_000;

export const FEED_REFOCUS_FRESH_MS = 5_000;

export function toFeedRoute(miniAppId: string): string {
  return `/miniapp-feed/${encodeURIComponent(miniAppId)}`;
}
