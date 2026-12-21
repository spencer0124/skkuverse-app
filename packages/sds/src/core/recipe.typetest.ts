import type { RecipeTheme } from './recipe';
import { buttonVariantMap } from '../components/button/Button';
import { createRecipe } from './createRecipe';
import { usePressFeedback } from './usePressFeedback';

const chip = ({ color, radius }: RecipeTheme) =>
  ({
    base: { root: { borderRadius: radius.full }, label: {} },
    variants: {
      tone: { neutral: {}, brand: { root: { backgroundColor: color.bg.brandSolid } } },
      selected: { true: { label: { fontWeight: '700' } }, false: {} },
    },
    compoundVariants: [{ tone: 'brand', selected: true, style: { label: { color: color.fg.brand } } }],
    defaultVariants: { tone: 'neutral', selected: false },
  }) as const;

const useChip = createRecipe(chip);

export function RecipeTypeTests() {
  const styles = useChip({ tone: 'brand', selected: true });
  useChip();
  void styles.root;
  void styles.label;
  // @ts-expect-error
  void styles.icon;
  // @ts-expect-error
  useChip({ tone: 'critical' });
  // @ts-expect-error
  useChip({ size: 'small' });
  // @ts-expect-error
  useChip({ selected: 'true' });
  const tones: readonly ('neutral' | 'brand')[] = useChip.variantMap.tone;
  const selected: readonly boolean[] = useChip.variantMap.selected;
  void tones;
  void selected;
  const buttonTones: readonly ('brand' | 'critical' | 'neutral')[] = buttonVariantMap.tone;
  const buttonDisabled: readonly boolean[] = buttonVariantMap.disabled;
  void buttonTones;
  void buttonDisabled;
  // @ts-expect-error
  void buttonVariantMap.type;
  usePressFeedback({ bg: 'brandSolid' });
  usePressFeedback({ bg: 'transparent' });
  // @ts-expect-error
  usePressFeedback({ bg: 'disabled' });
  // @ts-expect-error
  usePressFeedback({ bg: 'brandSolidPressed' });
  return null;
}

const badDefault = ({ radius }: RecipeTheme) =>
  ({
    base: { root: { borderRadius: radius.r2 } },
    variants: { tone: { neutral: {}, brand: {} } },
    defaultVariants: { tone: 'critical' },
  }) as const;
// @ts-expect-error
createRecipe(badDefault);

const badCompoundValue = ({ radius }: RecipeTheme) =>
  ({
    base: { root: { borderRadius: radius.r2 } },
    variants: { tone: { neutral: {}, brand: {} } },
    compoundVariants: [{ tone: 'critical', style: { root: {} } }],
    defaultVariants: { tone: 'neutral' },
  }) as const;
// @ts-expect-error
createRecipe(badCompoundValue);

const badVariantSlot = ({ radius }: RecipeTheme) =>
  ({
    base: { root: { borderRadius: radius.r2 } },
    variants: { tone: { neutral: { root: {}, rooot: {} } } },
    defaultVariants: { tone: 'neutral' },
  }) as const;
// @ts-expect-error
createRecipe(badVariantSlot);

const badCompoundSlot = ({ radius }: RecipeTheme) =>
  ({
    base: { root: { borderRadius: radius.r2 }, label: {} },
    variants: { tone: { neutral: {}, brand: {} } },
    compoundVariants: [{ tone: 'brand', style: { root: {}, labl: {} } }],
    defaultVariants: { tone: 'neutral' },
  }) as const;
// @ts-expect-error
createRecipe(badCompoundSlot);

const reservedName = ({ radius }: RecipeTheme) =>
  ({
    base: { root: { borderRadius: radius.r2 } },
    variants: { style: { a: {} } },
    defaultVariants: { style: 'a' },
  }) as const;
// @ts-expect-error
createRecipe(reservedName);
