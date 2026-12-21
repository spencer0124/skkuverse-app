import { useSemanticColors, useSurface } from '@skkuverse/sds';

export function useControlFill() {
  const color = useSemanticColors();
  return useSurface() === 'glass' ? color.bg.glassControl : color.bg.neutralWeak;
}
