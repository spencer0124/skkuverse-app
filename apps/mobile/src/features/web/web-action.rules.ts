import { parseMapPlaceRef, parseMiniAppTarget } from '@skkuverse/shared';

export const WEB_ACTION_TYPES = ['map', 'miniapp'] as const;

export type WebActionType = (typeof WEB_ACTION_TYPES)[number];

export interface WebAction {
  actionType: WebActionType;
  actionValue: string;
}

export function resolveWebAction(actionType: unknown, actionValue: unknown): WebAction | null {
  if (typeof actionValue !== 'string') return null;
  switch (actionType) {
    case 'map':
      return parseMapPlaceRef(actionValue) ? { actionType, actionValue } : null;
    case 'miniapp':
      return parseMiniAppTarget(actionValue) ? { actionType, actionValue } : null;
    default:
      return null;
  }
}

export const WEB_BRIDGE_ADVERTISEMENT_JS = `(function () {
  var host = window.skkuverse || (window.skkuverse = {});
  host.bridge = Object.freeze({ actions: Object.freeze(${JSON.stringify(WEB_ACTION_TYPES)}) });
})();
true;`;
