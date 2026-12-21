import type { TabSource } from './notices.types';

export interface FilterPickerSourcesOptions {
  showUnsupported: boolean;
}

export function filterPickerSources(
  sources: readonly TabSource[],
  opts: FilterPickerSourcesOptions,
): TabSource[] {
  if (opts.showUnsupported) return [...sources];
  return sources.filter((s) => s.noticeAvailable);
}

export function isUnsupportedSource(source: TabSource): boolean {
  return !source.noticeAvailable && source.excludeReason !== null;
}
