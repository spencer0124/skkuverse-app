import { resolveInitialTabRouteName, useSettingsStore } from '@skkuverse/shared';

export function initialTabRouteName(): string {
  return resolveInitialTabRouteName(useSettingsStore.getState().lastTab);
}
