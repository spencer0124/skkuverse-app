import { createContext, useContext, useEffect } from 'react';
import { useNavigation } from 'expo-router';
import type { TabRoute } from '@skkuverse/shared';

export interface TabRetapRegistry {
  register: (tab: TabRoute, scrollToTop: () => void) => () => void;
}

export const TabRetapContext = createContext<TabRetapRegistry | null>(null);

export function useScrollToTopOnRetap(tab: TabRoute | null, scrollToTop: () => void): void {
  const registry = useContext(TabRetapContext);
  const navigation = useNavigation();

  useEffect(() => {
    if (!registry || !tab) return;
    return registry.register(tab, () => {
      if (navigation.isFocused()) scrollToTop();
    });
  }, [registry, tab, navigation, scrollToTop]);
}
