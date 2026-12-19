import { useSemanticColors, useSurface } from '@skkuverse/sds';

/** WHY: on a glass sheet `neutralWeak` vanishes into the veil, so a control there takes the translucent `glassControl`. */
export function useControlFill() {
  const color = useSemanticColors();
  return useSurface() === 'glass' ? color.bg.glassControl : color.bg.neutralWeak;
}
