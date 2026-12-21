// CONTRACT: a check outside this repository loads this file with Node type stripping and no node_modules, so it imports nothing.
export const ALL_NOTICE_TABS_ON: Record<string, boolean> = {};

export const DEFAULT_PREFS = {
  enabled: false,
  categoryEnabled: { essential: true, services: false, notices: false },
  noticeTabEnabled: ALL_NOTICE_TABS_ON,
  pickerSelections: {},
  subscribedTopics: [],
  derivedAt: null,
  onboardedAt: null,
};
