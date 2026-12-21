import { resolveInitialTabRouteName, useSettingsStore } from '@skkuverse/shared';

export const INITIAL_TAB_ROUTE_NAME = resolveInitialTabRouteName(useSettingsStore.getState().lastTab);
