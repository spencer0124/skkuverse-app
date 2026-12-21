import { Tabs, useSegments, useNavigation } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import type { NavigationState } from "expo-router/react-navigation";
import { useEffect } from "react";
import { Platform } from "react-native";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { useT } from "@skkuverse/shared";
import type { TabRoute } from "@skkuverse/shared";
import { TAB_GLYPHS } from "@/bootstrap/tab-icons.constants";
import { VALID_TABS, screenToTabRoute, tabRouteToScreen } from "@/bootstrap/tabs.rules";
import { useTabLayout } from "@/bootstrap/useTabLayout";
import { useNoticesAccessory } from "@/features/notices/useNoticesAccessory";
import { logTabSwitch } from "@/platform/analytics";
import { NoticesAccessoryBar } from "@/features/notices/NoticesAccessoryBar";
import { Txt, useSemanticColors } from '@skkuverse/sds';

const GLASS_AVAILABLE = isLiquidGlassAvailable();

const NOTICES_BADGE_VISIBLE = false;

const JS_TAB_ICON_SIZE = 22;

function renderTabGlyph(tab: TabRoute, focused: boolean, active: string, inactive: string) {
  const { Icon, scale } = TAB_GLYPHS[tab];
  return <Icon size={JS_TAB_ICON_SIZE * scale} color={focused ? active : inactive} weight={focused ? "fill" : "regular"} />;
}

function NoticesBottomAccessoryGate() {
  const segments = useSegments();
  if (segments.length > 2) return null;
  return <NoticesAccessoryBar />;
}

export function NativeTabsShell() {
  const semantic = useSemanticColors();
  const iconActive = semantic.fg.neutral;
  const iconInactive = semantic.fg.placeholder;
  const { t } = useT();
  const { lastTab, setLastTab, unreadCount } = useTabLayout();
  const segments: string[] = useSegments();
  const isNoticesTab =
    segments[0] === '(tabs)' && segments[1] === 'notices';
  const noticesAccessoryAllowed = useNoticesAccessory();
  const showNoticesAccessory = isNoticesTab && noticesAccessoryAllowed;

  const initialTab: TabRoute = VALID_TABS.includes(lastTab) ? lastTab : 'home';
  const initialRouteName = tabRouteToScreen(initialTab);

  const navigation = useNavigation();
  const activeTabKey: TabRoute =
    segments[0] === '(tabs)' && VALID_TABS.includes(segments[1] as TabRoute)
      ? (segments[1] as TabRoute)
      : initialTab;

  useEffect(() => {
    navigation.setOptions({ title: t(`nav.${activeTabKey}`) });
  }, [activeTabKey, t, navigation]);

  const noticesBadge: number | string | undefined =
    NOTICES_BADGE_VISIBLE && unreadCount > 0
      ? (unreadCount > 99 ? '99+' : unreadCount)
      : undefined;

  if (Platform.OS === 'ios' && GLASS_AVAILABLE) {
    return (
      <NativeTabs
        iconColor={{ default: iconInactive, selected: iconActive }}
        labelStyle={{
          default: { color: iconInactive },
          selected: { color: iconActive },
        }}
        // a tab screen's root must be a ScrollView, SectionList or FlatList, or the bar
        // never minimizes.
        minimizeBehavior="onScrollDown"
      >
        {showNoticesAccessory && (
          <NativeTabs.BottomAccessory>
            <NoticesBottomAccessoryGate />
          </NativeTabs.BottomAccessory>
        )}
        <NativeTabs.Trigger name="home">
          <NativeTabs.Trigger.Icon
            src={{
              default: require('../../assets/tab-icons/squares-four-outline.png'),
              selected: require('../../assets/tab-icons/squares-four-filled.png'),
            }}
          />
          <NativeTabs.Trigger.Label>{t("nav.home")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="notices">
          <NativeTabs.Trigger.Icon
            src={{
              default: require('../../assets/tab-icons/megaphone-simple-outline.png'),
              selected: require('../../assets/tab-icons/megaphone-simple-filled.png'),
            }}
          />
          <NativeTabs.Trigger.Label>{t("nav.notices")}</NativeTabs.Trigger.Label>
          {NOTICES_BADGE_VISIBLE && unreadCount > 0 && (
            <NativeTabs.Trigger.Badge>{unreadCount > 99 ? '99+' : String(unreadCount)}</NativeTabs.Trigger.Badge>
          )}
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="campus">
          <NativeTabs.Trigger.Icon
            src={{
              default: require('../../assets/tab-icons/map-trifold-outline.png'),
              selected: require('../../assets/tab-icons/map-trifold-filled.png'),
            }}
          />
          <NativeTabs.Trigger.Label>{t("nav.campus")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="transit">
          <NativeTabs.Trigger.Icon
            src={{
              default: require('../../assets/tab-icons/bus-outline.png'),
              selected: require('../../assets/tab-icons/bus-filled.png'),
            }}
          />
          <NativeTabs.Trigger.Label>{t("nav.transit")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    );
  }

  return (
    <Tabs
      initialRouteName={initialRouteName}
      screenListeners={{
        state: (e) => {
          const state = (e.data as { state: NavigationState }).state;
          const route = state.routes[state.index];
          const mapped = route?.name ? screenToTabRoute(route.name) : null;
          if (mapped) {
            logTabSwitch(mapped, { withCause: false });
            setLastTab(mapped);
          }
        },
      }}
      screenOptions={{
        tabBarActiveTintColor: iconActive,
        tabBarInactiveTintColor: iconInactive,
        tabBarStyle: {
          backgroundColor: semantic.bg.layerDefault,
          borderTopColor: semantic.stroke.neutralMuted,
          borderTopWidth: 0.5,
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t("nav.home"),
          tabBarIcon: ({ focused }) => renderTabGlyph("home", focused, iconActive, iconInactive),
          tabBarLabel: ({ focused }) => (
            <Txt typography="t1" fontWeight={focused ? "medium" : "regular"} color={focused ? "neutral" : "placeholder"}>
              {t("nav.home")}
            </Txt>
          ),
        }}
      />
      <Tabs.Screen
        name="notices"
        options={{
          title: t("nav.notices"),
          tabBarBadge: noticesBadge,
          tabBarIcon: ({ focused }) => renderTabGlyph("notices", focused, iconActive, iconInactive),
          tabBarLabel: ({ focused }) => (
            <Txt typography="t1" fontWeight={focused ? "medium" : "regular"} color={focused ? "neutral" : "placeholder"}>
              {t("nav.notices")}
            </Txt>
          ),
        }}
      />
      <Tabs.Screen
        name="campus"
        options={{
          title: t("nav.campus"),
          tabBarIcon: ({ focused }) => renderTabGlyph("campus", focused, iconActive, iconInactive),
          tabBarLabel: ({ focused }) => (
            <Txt typography="t1" fontWeight={focused ? "medium" : "regular"} color={focused ? "neutral" : "placeholder"}>
              {t("nav.campus")}
            </Txt>
          ),
        }}
      />
      <Tabs.Screen
        name="transit"
        options={{
          title: t("nav.transit"),
          tabBarIcon: ({ focused }) => renderTabGlyph("transit", focused, iconActive, iconInactive),
          tabBarLabel: ({ focused }) => (
            <Txt typography="t1" fontWeight={focused ? "medium" : "regular"} color={focused ? "neutral" : "placeholder"}>
              {t("nav.transit")}
            </Txt>
          ),
        }}
      />
    </Tabs>
  );
}
