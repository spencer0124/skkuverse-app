import { FALLBACK_TAB_EMOJI, TAB_EMOJI } from '@/features/notifications/notice-tab.constants';
import type { NoticeListItem, NoticeTab, NoticeTabsConfig } from './notices.types';

export function showsOnboardingLanding({
  isAnonymous,
  onboardingCompleted,
}: {
  isAnonymous: boolean;
  onboardingCompleted: boolean;
}): boolean {
  return isAnonymous || !onboardingCompleted;
}

function findSource(config: NoticeTabsConfig | undefined, sourceId: string): { tab: NoticeTab; name: string } | null {
  if (!config) return null;
  for (const tab of config.tabs) {
    if (tab.tabMode === 'fixed' && tab.fixed?.sourceId === sourceId) return { tab, name: tab.fixed.name };
    const source = tab.tabMode === 'picker' ? tab.picker?.sources.find((s) => s.id === sourceId) : undefined;
    if (source) return { tab, name: source.name };
  }
  return null;
}

export function toSourceName(config: NoticeTabsConfig | undefined, sourceId: string): string | null {
  return findSource(config, sourceId)?.name ?? null;
}

export function toTabEmoji(config: NoticeTabsConfig | undefined, sourceId: string): string {
  const tab = findSource(config, sourceId)?.tab;
  return (tab && TAB_EMOJI[tab.key]) ?? FALLBACK_TAB_EMOJI;
}

export function toListTitle({ title, listTitle }: Pick<NoticeListItem, 'title' | 'listTitle'>): string {
  return listTitle?.trim() || title;
}

export function toBoardName(
  config: NoticeTabsConfig | undefined,
  { sourceId, department }: { sourceId: string; department: string | null },
): string | null {
  return toSourceName(config, sourceId) ?? department;
}
