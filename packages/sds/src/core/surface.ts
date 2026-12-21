import type { PressableBgToken } from './pressFeedback';

export type Surface = 'opaque' | 'glass';

const LAYER_ROLES: ReadonlySet<PressableBgToken> = new Set(['layerDefault', 'layerFloating']);

export function surfaceBg(bg: PressableBgToken, surface: Surface): PressableBgToken {
  return surface === 'glass' && LAYER_ROLES.has(bg) ? 'transparent' : bg;
}
