import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router/react-navigation';
import { TabSlot, useTabsWithTriggers, type TabsDescriptor, type TabsSlotRenderOptions } from 'expo-router/ui';
import type { TabRoute } from '@skkuverse/shared';
import { GLASS_AVAILABLE } from '@skkuverse/sds';
import { TabBarInsetContext } from '@/components/useTabBarInset';
import { TabRetapContext, type TabRetapRegistry } from '@/components/useScrollToTopOnRetap';
import { TabBarMinimizeProvider } from '@/components/useTabBarMinimize';
import { MapHost } from '@/features/map/MapHost';
import { LOCATION_SUGGESTIONS } from './shell.constants';
import { MAP_TAB_OF_ROUTE } from '@/features/map/map-tabs.constants';
import { MapSheetViews } from '@/features/map/MapSheetViews';
import { backOnMapTab, followFocusedRoute, popMapTaskToRoot } from '@/features/map/map.service';
import type { MapTabId } from '@/features/map/map-config.types';
import type { MapRootSheets } from '@/features/map/map-host.types';
import { MAP_SHEET_PROFILES } from '@/features/map/sheet-stack.constants';
import type { MapSheetViewTable } from '@/features/map/sheet-views.types';
import { NoticesAccessoryShownContext, useNoticesAccessoryAllowed } from '@/features/notices/useNoticesAccessoryAllowed';
import { TransitPlaceFeed } from '@/features/transit/TransitPlaceFeed';
import { TransitSheetViews } from '@/features/transit/TransitSheetViews';
import { logSharedMapTabSwitch } from '@/platform/analytics';
import { useScreenReader } from '@/platform/useScreenReader';
import { SharedMapTabBar, useKeyboardShown, useReduceTransparency } from './SharedMapTabBar';
import {
  NOTICES_BADGE_VISIBLE,
  TAB_BACK_BEHAVIOR,
  TAB_ORDER,
  decideRetap,
  decideShellBack,
  noticesBadge,
  sharedMapChrome,
  tabContentLayout,
} from './tab-bar.rules';
import { screenToTabRoute, tabRootOfSegments } from './tabs.rules';
import { useBackMenuTitle } from './useBackMenuTitle';
import { useTabFocusTracking } from './useTabFocusTracking';
import { useTabLayout } from './useTabLayout';
import { useTabSegments } from './useTabSegments';

const SHEET_VIEWS = { ...MapSheetViews, ...TransitSheetViews } satisfies MapSheetViewTable;

const ROOT_SHEETS = {
  map: { profile: MAP_SHEET_PROFILES.thisWeekRoot, legacyPosition: null },
  transit: { profile: MAP_SHEET_PROFILES.transitRoot, legacyPosition: null },
} satisfies MapRootSheets;

// `Tabs` only finds a `<TabList>` that is its direct child, and this bar sits inside the map host.
const TRIGGERS = TAB_ORDER.map((tab) => ({ type: 'internal' as const, name: tab, href: `/${tab}` as const }));

const OFF_SCREEN_TOP = 30000;

const styles = StyleSheet.create({
  root: { flex: 1 },
  // `TabSlot` ignores a `pointerEvents` prop.
  slot: { flex: 1, pointerEvents: 'box-none' },
  tabClip: { overflow: 'hidden' },
  tabContent: { flex: 1 },
  detached: { top: OFF_SCREEN_TOP },
});

interface ShellTabScreenProps {
  isFocused: boolean;
  inset: number;
  children: ReactNode;
}

function ShellTabScreen({ isFocused, inset, children }: ShellTabScreenProps) {
  const touch = isFocused ? 'box-none' : 'none';
  return (
    <View
      pointerEvents={touch}
      accessibilityElementsHidden={!isFocused}
      importantForAccessibility={isFocused ? 'auto' : 'no-hide-descendants'}
      style={[StyleSheet.absoluteFill, styles.tabClip]}
    >
      <View
        collapsable={false}
        removeClippedSubviews={Platform.OS === 'ios' ? !isFocused : true}
        pointerEvents={touch}
        style={[styles.tabContent, isFocused ? null : styles.detached]}
      >
        <TabBarInsetContext.Provider value={inset}>{children}</TabBarInsetContext.Provider>
      </View>
    </View>
  );
}

export function SharedMapShell() {
  const router = useRouter();
  const { unreadCount } = useTabLayout();
  const { NavigationContent } = useTabsWithTriggers({ triggers: TRIGGERS, backBehavior: TAB_BACK_BEHAVIOR });

  const { segments, tabRoute } = useTabSegments();

  const [mapTab, setMapTab] = useState<MapTabId>('map');
  const nextMapTab = tabRoute ? MAP_TAB_OF_ROUTE[tabRoute] : null;
  if (nextMapTab && nextMapTab !== mapTab) setMapTab(nextMapTab);

  const focusedRoute = useRef(tabRoute);
  useEffect(() => {
    followFocusedRoute(focusedRoute.current, tabRoute);
    focusedRoute.current = tabRoute;
  }, [tabRoute]);

  useBackMenuTitle(tabRoute);

  useTabFocusTracking(tabRoute, logSharedMapTabSwitch);

  const reduceTransparency = useReduceTransparency();
  const { glass, isNoticesAccessoryShown } = sharedMapChrome({ glassAvailable: GLASS_AVAILABLE, reduceTransparency });
  const toolbar = useMemo(() => ({ glass }), [glass]);
  const screenReaderOn = useScreenReader();
  const keyboardShown = useKeyboardShown();
  const reduceMotion = useReducedMotion();
  const [barInset, setBarInset] = useState(0);
  const [accessoryInset, setAccessoryInset] = useState(0);
  const noticesAccessoryAllowed = useNoticesAccessoryAllowed();
  const showNoticesAccessory =
    isNoticesAccessoryShown && tabRootOfSegments(segments) === 'notices' && noticesAccessoryAllowed;

  const renderTab = useCallback(
    (descriptor: TabsDescriptor, { isFocused, loaded }: TabsSlotRenderOptions) => {
      if (!loaded && !isFocused) return null;
      const route = screenToTabRoute(descriptor.route.name);
      const layout = route
        ? tabContentLayout(route, { bar: barInset, accessory: route === 'notices' ? accessoryInset : 0 })
        : { inset: 0 };
      return (
        <ShellTabScreen key={descriptor.route.key} isFocused={isFocused} inset={layout.inset}>
          {descriptor.render()}
        </ShellTabScreen>
      );
    },
    [barInset, accessoryInset],
  );

  const retap = useMemo(() => {
    const scrollers = new Map<TabRoute, Set<() => void>>();
    const registry: TabRetapRegistry = {
      register: (tab, scrollToTop) => {
        const set = scrollers.get(tab) ?? new Set();
        set.add(scrollToTop);
        scrollers.set(tab, set);
        return () => set.delete(scrollToTop);
      },
    };
    const scrollToTop = (tab: TabRoute) => scrollers.get(tab)?.forEach((scroll) => scroll());
    return { registry, scrollToTop };
  }, []);

  const handleTabPress = useCallback(
    (tab: TabRoute) => {
      if (tab !== tabRoute) return;
      const decision = decideRetap(tab);
      if (decision.kind === 'mapTask' && popMapTaskToRoot(decision.tab)) return;
      retap.scrollToTop(tab);
    },
    [tabRoute, retap],
  );

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        const decision = decideShellBack(tabRoute);
        switch (decision.kind) {
          case 'system':
            return false;
          case 'mapTab':
            if (backOnMapTab(decision.tab, SHEET_VIEWS, screenReaderOn) === 'home') router.navigate('/home');
            return true;
          case 'home':
            router.navigate('/home');
            return true;
        }
      });
      return () => sub.remove();
    }, [tabRoute, router, screenReaderOn]),
  );

  const content = (
    <NavigationContent>
      <TabRetapContext.Provider value={retap.registry}>
        <TabBarInsetContext.Provider value={barInset}>
          <MapHost
            sheetViews={SHEET_VIEWS}
            rootSheets={ROOT_SHEETS}
            tabScope="byTab"
            tab={mapTab}
            hiddenFromScreenReader={screenReaderOn}
            visibleMapCamera
            launchAtUser={LOCATION_SUGGESTIONS}
            campusSuggestions={LOCATION_SUGGESTIONS}
            toolbar={toolbar}
          >
            <TransitPlaceFeed />
            <NoticesAccessoryShownContext.Provider value={isNoticesAccessoryShown}>
              <TabSlot detachInactiveScreens={false} style={styles.slot} renderFn={renderTab} />
            </NoticesAccessoryShownContext.Provider>
            <SharedMapTabBar
              glass={glass}
              hidden={keyboardShown}
              focusedTab={tabRoute}
              onTabPress={handleTabPress}
              noticesBadge={noticesBadge(unreadCount, NOTICES_BADGE_VISIBLE)}
              showNoticesAccessory={showNoticesAccessory}
              onInsetChange={setBarInset}
              onAccessoryChange={setAccessoryInset}
            />
          </MapHost>
        </TabBarInsetContext.Provider>
      </TabRetapContext.Provider>
    </NavigationContent>
  );

  return (
    <View style={styles.root}>
      {reduceMotion ? content : <TabBarMinimizeProvider>{content}</TabBarMinimizeProvider>}
    </View>
  );
}
