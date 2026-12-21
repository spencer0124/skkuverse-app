import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollView } from 'react-native';
import type { MealsCode } from '../meals.types';

const SELF_SCROLL_IGNORE_MS = 600;

export function useMealSectionScroll(
  scrollRef: RefObject<ScrollView | null>,
  codes: MealsCode[],
  landingKey: string,
  landingCode: MealsCode | undefined,
) {
  const sectionY = useRef(new Map<MealsCode, number>());
  const ignoreScrollUntil = useRef(0);
  const landing = useRef<MealsCode | null>(null);
  const [picked, setPicked] = useState<{ key: string; code: MealsCode }>();
  const active = picked?.key === landingKey ? picked.code : landingCode;

  const show = (code: MealsCode | undefined) => {
    if (code && code !== active) setPicked({ key: landingKey, code });
  };

  const scrollToSection = (code: MealsCode, animated: boolean) => {
    ignoreScrollUntil.current = Date.now() + SELF_SCROLL_IGNORE_MS;
    show(code);
    scrollRef.current?.scrollTo({ y: sectionY.current.get(code) ?? 0, animated });
  };

  const resetToLanding = useEffectEvent(() => {
    sectionY.current.clear();
    landing.current = landingCode ?? null;
    if (!landingCode) scrollRef.current?.scrollTo({ y: 0, animated: false });
  });

  useEffect(() => {
    resetToLanding();
  }, [landingKey]);

  return {
    activeCode: active && codes.includes(active) ? active : codes[0],
    onTabChange: (code: MealsCode) => scrollToSection(code, true),
    onSectionLayout: (code: MealsCode, e: LayoutChangeEvent) => {
      sectionY.current.set(code, e.nativeEvent.layout.y);
      if (landing.current === code) {
        landing.current = null;
        scrollToSection(code, false);
      }
    },
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (Date.now() < ignoreScrollUntil.current) return;
      const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
      const atEnd = contentOffset.y + layoutMeasurement.height >= contentSize.height - 2;
      const reached = codes.filter((code) => (sectionY.current.get(code) ?? Infinity) <= contentOffset.y + 1);
      show(atEnd ? codes.at(-1) : (reached.at(-1) ?? codes[0]));
    },
    onScrollBeginDrag: () => {
      landing.current = null;
      ignoreScrollUntil.current = 0;
    },
  };
}
