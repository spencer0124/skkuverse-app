import type { RecipeStyle } from '../../core/recipe';
import type { TxtOwnedStyleKey, TxtStyle } from './Txt';

const OWNED: readonly TxtOwnedStyleKey[] = ['fontSize', 'lineHeight', 'letterSpacing', 'fontFamily', 'fontWeight'];

const withoutTypeKeys = new WeakMap<RecipeStyle, TxtStyle>();

export function txtSlot(slot: RecipeStyle): TxtStyle;
export function txtSlot(slot: RecipeStyle | undefined | false): TxtStyle | undefined;
export function txtSlot(slot: RecipeStyle | undefined | false): TxtStyle | undefined {
  if (!slot) return undefined;
  let style = withoutTypeKeys.get(slot);
  if (style === undefined) {
    const copy: Record<string, unknown> = { ...slot };
    for (const key of OWNED) delete copy[key];
    style = copy as TxtStyle;
    withoutTypeKeys.set(slot, style);
  }
  return style;
}
