import type { TabRoute } from '../store/settings';

const VALID_TABS: readonly TabRoute[] = ['home', 'campus', 'transit', 'notices'];

export function resolveInitialTabRouteName(lastTab: unknown): string {
  if (typeof lastTab === 'string' && (VALID_TABS as readonly string[]).includes(lastTab)) {
    return lastTab;
  }
  return 'home';
}
