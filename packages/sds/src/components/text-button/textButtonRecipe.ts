/** WHY: textButtonRecipe.test.mts loads this file under plain Node, so it imports types only. */
import type { RecipeTheme } from '../../core/recipe';

export type TextButtonVariant = 'arrow' | 'underline' | 'clear' | 'dropdown';

export const TEXT_BUTTON_ARROW = ' ›';

export const TEXT_BUTTON_CARET_SCALE = 0.85;

export function textButtonRecipe({ color, spacing }: RecipeTheme) {
  return {
    base: {
      root: { alignSelf: 'flex-start' },
      label: { color: color.fg.neutral },
      caret: { color: color.fg.placeholder },
    },
    variants: {
      variant: {
        arrow: {},
        underline: { label: { textDecorationLine: 'underline' } },
        clear: {},
        dropdown: { root: { flexDirection: 'row', alignItems: 'center', gap: spacing.x0_5 } },
      },
      disabled: {
        true: { label: { color: color.fg.disabled }, caret: { color: color.fg.disabled } },
        false: {},
      },
    },
    defaultVariants: { variant: 'clear', disabled: false },
  } as const;
}
