import { useCallback } from 'react';
import {
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import type { WebViewNavigation } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DotsThreeIcon } from 'phosphor-react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { GLASS_AVAILABLE, Loader, Toast, useSemanticColors, createThemedStyles } from '@skkuverse/sds';
import { useDefaultHeaderOptions } from '@/components/useDefaultHeaderOptions';
import { HeaderIconButton } from '@/components/HeaderIconButton';
import { HeaderPill } from './components/HeaderPill';
import { BottomBar } from './components/BottomBar';
import { FloatingBackButton } from './components/FloatingBackButton';
import { FloatingMoreButton } from './components/FloatingMoreButton';
import { MoreSheet } from './components/MoreSheet';
import { NoticeBanner } from './components/NoticeBanner';
import { BAR_H, BAR_MIN_PAD_BOTTOM, BAR_PAD_TOP } from './components/bottom-bar.constants';
import { useCollapsingBar } from './components/useCollapsingBar';
import { pillLabelTone } from './pill.rules';
import { useMiniAppShell } from './useMiniAppShell';

const HEADER_PILL_SIDE_RESERVE = 140;

// unstable_headerRightItems takes an SF Symbol or an image only, so the icon is a baked PNG.
const ICON_MORE = require('../../../../assets/header-icons/dots-three.png');

export function MiniAppShellScreen(params: { id?: string; path?: string; source?: string }) {
  const styles = useStyles();
  const color = useSemanticColors();
  const headerOptions = useDefaultHeaderOptions();
  const insets = useSafeAreaInsets();
  const bottomBarAboveSafeArea =
    BAR_PAD_TOP + BAR_H + Math.max(insets.bottom, BAR_MIN_PAD_BOTTOM) - insets.bottom;
  const {
    miniAppPush,
    masterEnabled,
    showPushToggle,
    moreOpen,
    closeMore,
    handleTogglePush,
    detail,
    shell,
    bar,
    isBottomBar,
    isOverlay,
    initialUrl,
    pill,
    webRef,
    headerHeight,
    onScrollY,
    onLoadStart,
    source,
    canGoBack,
    canGoForward,
    noticeVisible,
    dismissNotice,
    onNavChange: onShellNavChange,
    handleMessage,
    bootstrapScript,
    markLoad,
    goBack,
    goForward,
    openMore,
    handleMenuRefresh,
    onShouldStartLoad,
  } = useMiniAppShell(params, { insets, bottomBarAboveSafeArea });
  const floatingHeaderButtons = isOverlay && !GLASS_AVAILABLE;
  const headerCannotMoveFrame = isOverlay || Platform.OS === 'ios';
  const pillTone = pillLabelTone(shell.statusBar, GLASS_AVAILABLE);


  const { width: screenW } = useWindowDimensions();
  const collapsingBar = useCollapsingBar(screenW, isBottomBar);
  const { expand: expandBar, onScroll: onBarScroll } = collapsingBar;
  const headerPillMaxW = Math.max(80, screenW - HEADER_PILL_SIDE_RESERVE);

  const onNavChange = useCallback(
    (nav: WebViewNavigation) => {
      onShellNavChange(nav);
      expandBar();
    },
    [onShellNavChange, expandBar],
  );

  const onScroll = useCallback(
    (e: { nativeEvent: { contentOffset: { y: number } } }) => {
      const y = e.nativeEvent.contentOffset.y;
      onScrollY(y);
      onBarScroll(y);
    },
    [onScrollY, onBarScroll],
  );

  const headerPill =
    bar === 'top' && pill.name ? (
      <HeaderPill logo={pill.logo} faviconUri={pill.faviconUri} name={pill.name} tone={pillTone} maxWidth={headerPillMaxW} />
    ) : null;

  const headerItems = floatingHeaderButtons
    ? {
        headerBackVisible: false,
        headerLeft: () => <FloatingBackButton pill={headerPill} />,
        headerRight: () => <FloatingMoreButton onPress={openMore} />,
      }
    : {
        ...(headerPill
          ? Platform.OS === 'ios'
            ? {
                headerBackVisible: true,
                unstable_headerLeftItems: () => [
                  { type: 'custom' as const, element: headerPill, hidesSharedBackground: true },
                ],
              }
            : { headerBackVisible: true, headerLeft: () => headerPill }
          : {}),
        ...(Platform.OS === 'ios'
          ? {
              unstable_headerRightItems: () => [
                {
                  type: 'button' as const,
                  label: '',
                  icon: { type: 'image' as const, source: ICON_MORE, tinted: false },
                  sharesBackground: true,
                  accessibilityLabel: '더보기',
                  onPress: openMore,
                },
              ],
            }
          : {
              headerRight: () => (
                <View style={styles.rightGroup}>
                  <HeaderIconButton onPress={openMore} accessibilityLabel="더보기">
                    <DotsThreeIcon size={22} color={color.fg.neutralMuted} weight="bold" />
                  </HeaderIconButton>
                </View>
              ),
            }),
      };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: shell.background },
        headerCannotMoveFrame && !isOverlay && { paddingTop: headerHeight },
      ]}
    >
      <StatusBar style={shell.statusBar === 'light' ? 'light' : 'dark'} />
      <Stack.Screen
        options={{
          ...headerOptions,
          headerShown: true,
          title: '',
          ...(isOverlay
            ? { headerTransparent: true, headerStyle: { backgroundColor: 'transparent' } }
            : headerCannotMoveFrame
              ? { headerTransparent: true, headerStyle: { backgroundColor: shell.background } }
              : {}),
          ...headerItems,
          gestureEnabled: !canGoBack,
        }}
      />

      {initialUrl ? (
        <WebView
          ref={webRef}
          source={source}
          style={[styles.webview, { backgroundColor: shell.background }]}
          onNavigationStateChange={onNavChange}
          // A narrower whitelist makes the library launch app schemes itself, which would let any page open a
          // declared app on load.
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={onShouldStartLoad}
          onMessage={handleMessage}
          injectedJavaScriptBeforeContentLoaded={bootstrapScript}
          onScroll={onScroll}
          onLoadStart={onLoadStart}
          onLoadEnd={() => markLoad('load_end')}
          onError={() => markLoad('error')}
          onHttpError={({ nativeEvent }) => {
            // Only the document's own 4xx and 5xx arrive, never a subresource's.
            if (nativeEvent.statusCode >= 400) markLoad('http_error', nativeEvent.statusCode);
          }}
          onContentProcessDidTerminate={() => markLoad('terminated')}
          onRenderProcessGone={() => markLoad('terminated')}
          javaScriptEnabled
          domStorageEnabled
          startInLoadingState
          renderLoading={() => (
            <View style={[styles.loading, { backgroundColor: shell.background }]}>
              <Loader size="medium" tone={shell.statusBar === 'light' ? 'staticWhite' : 'neutral'} delay={700} />
            </View>
          )}
          allowsBackForwardNavigationGestures={canGoBack}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
        />
      ) : (
        <View style={[styles.webview, { backgroundColor: shell.background }]} />
      )}

      {detail?.noticeBanner && noticeVisible && (
        <NoticeBanner
          title={detail.noticeBanner.title}
          subtitle={detail.noticeBanner.subtitle}
          onDismiss={dismissNotice}
          headerOverContent={headerCannotMoveFrame}
          headerHeight={headerHeight}
        />
      )}

      {isBottomBar && (
        <BottomBar
          bar={collapsingBar}
          insets={insets}
          canGoBack={canGoBack}
          canGoForward={canGoForward}
          goBack={goBack}
          goForward={goForward}
          pill={pill}
          pillTone={pillTone}
        />
      )}

      <MoreSheet
        open={moreOpen}
        onDismiss={closeMore}
        showPushToggle={showPushToggle}
        masterEnabled={masterEnabled}
        pushOn={miniAppPush.isOn}
        onTogglePush={handleTogglePush}
        onRefresh={handleMenuRefresh}
      />
      <Toast
        open={miniAppPush.notice !== null}
        text={miniAppPush.notice ?? ''}
        onClose={miniAppPush.clearNotice}
      />
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  container: { flex: 1 },
  webview: { flex: 1 },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x2,
  },
}));
