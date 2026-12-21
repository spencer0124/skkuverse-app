import type { Campus } from '@skkuverse/shared';
import type { BundledExcludeReasonKey, NoticeTab } from './notices.types';

export type PickerRung = 'stored' | 'defaults' | 'first-source' | 'none';

export interface PickerSelection {
  ids: string[];
  rung: PickerRung;
}

export function resolvePickerSelection(
  tab: NoticeTab,
  stored: string[] | undefined,
): PickerSelection {
  if (!tab.picker) return { ids: [], rung: 'none' };
  const picker = tab.picker;
  const validIds = new Set(picker.sources.map((s) => s.id));

  if (stored && stored.length > 0) {
    const valid = stored.filter((id) => validIds.has(id));
    if (valid.length > 0) return { ids: valid, rung: 'stored' };
  }

  if (picker.defaultIds.length > 0) {
    return { ids: picker.defaultIds.filter((id) => validIds.has(id)), rung: 'defaults' };
  }

  if (picker.sources.length === 0) return { ids: [], rung: 'none' };
  return { ids: [picker.sources[0].id], rung: 'first-source' };
}

export interface TabSelection {
  ids: string[];
  rung: PickerRung | 'fixed';
}

export function resolveTabSelection(
  tab: NoticeTab,
  storedByTab: Record<string, string[]>,
): TabSelection {
  if (tab.tabMode === 'picker' && tab.picker) {
    return resolvePickerSelection(tab, storedByTab[tab.key]);
  }
  if (tab.tabMode === 'fixed' && tab.fixed) {
    return { ids: [tab.fixed.sourceId], rung: 'fixed' };
  }
  return { ids: [], rung: 'none' };
}

export function computeOnboardingPickerSeed(
  tab: NoticeTab,
  campus: Campus,
): string[] {
  if (tab.tabMode !== 'picker' || !tab.picker) return [];
  const picker = tab.picker;
  const validIds = new Set(picker.sources.map((s) => s.id));

  const common = picker.defaultIds.filter((id) => validIds.has(id));
  const campusAdds = (picker.campusDefaultIds[campus] ?? []).filter((id) =>
    validIds.has(id),
  );

  const seen = new Set<string>();
  const merged: string[] = [];
  for (const id of [...common, ...campusAdds]) {
    if (!seen.has(id)) {
      seen.add(id);
      merged.push(id);
    }
  }
  return merged.slice(0, picker.maxSelection);
}

const KNOWN_EXCLUDE_REASONS: ReadonlySet<BundledExcludeReasonKey> = new Set<BundledExcludeReasonKey>([
  'loginRequired',
  'noWebsite',
  'externalSystem',
  'accessRestricted',
  'temporarilyUnavailable',
]);

export function hasBundledExcludeReasonCopy(key: string | null): key is BundledExcludeReasonKey {
  return key !== null && KNOWN_EXCLUDE_REASONS.has(key as BundledExcludeReasonKey);
}
