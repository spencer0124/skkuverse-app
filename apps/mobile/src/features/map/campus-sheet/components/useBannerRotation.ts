import { useEffect, useState } from 'react';
import { Easing, runOnJS, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

const SLIDE_MS = 450;
const SLIDE_EASING = Easing.out(Easing.cubic);

export function useBannerRotation(rotateEverySec: number, isRotating: boolean) {
  const [step, setStep] = useState(0);
  const position = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isRotating) return undefined;
    const target = step + 1;
    const timer = setTimeout(() => {
      if (reducedMotion) {
        position.value = target;
        setStep(target);
        return;
      }
      position.value = withTiming(target, { duration: SLIDE_MS, easing: SLIDE_EASING }, (finished) => {
        if (finished) runOnJS(setStep)(target);
      });
    }, rotateEverySec * 1000);
    return () => clearTimeout(timer);
  }, [isRotating, step, rotateEverySec, reducedMotion, position]);

  return { step, position };
}
