import { useRef, useCallback, useEffect, useState } from 'react';
import { BackHandler, Platform } from 'react-native';
import type {
  WebView,
  WebViewMessageEvent,
  WebViewNavigation,
  WebViewProps,
} from 'react-native-webview';
import { getBridgeOrigins, getMiniAppOrigins, toBrowserUrl } from '@skkuverse/shared';
import { parseWebMessage, type WebToAppMessage } from '@skkuverse/bridge';
import { resolveWebviewCapabilities } from '../capabilities.rules';
import { handOffAppLinks, openAppFirst, performWebAction } from '../web.service';
import { OPENABLE_APP_SCHEMES } from '../../../../config/external-apps';
import { playWebHaptic } from '@/platform/haptics';
import { openExternalUrl } from '@/platform/handoff';

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return '';
  }
}

function parseGrantedMessage({ nativeEvent }: WebViewMessageEvent): WebToAppMessage | null {
  const msg = parseWebMessage(nativeEvent.data);
  if (!msg) return null;
  const granted = resolveWebviewCapabilities(nativeEvent.url, getBridgeOrigins(), getMiniAppOrigins());
  return granted.includes(msg.type) ? msg : null;
}

export function useWebBrowser({ title, url }: { title?: string; url?: string }) {
  const webViewRef = useRef<WebView>(null);

  const [pageTitle, setPageTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const canGoBackRef = useRef(false);

  const startUrl = toBrowserUrl(url);

  const headerTitle = title || pageTitle || hostOf(startUrl ?? '');
  const backSwipeOwner = canGoBack ? 'page' : 'screen';

  const onNavigationStateChange = useCallback((nav: WebViewNavigation) => {
    if (nav.title) setPageTitle(nav.title);
    setCanGoBack(nav.canGoBack);
    canGoBackRef.current = nav.canGoBack;
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBackRef.current) {
        webViewRef.current?.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, []);

  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    const msg = parseGrantedMessage(event);
    if (!msg) return;

    switch (msg.type) {
      case 'web:open-url':
        void openAppFirst(msg, openExternalUrl, OPENABLE_APP_SCHEMES);
        break;
      case 'web:haptic':
        playWebHaptic(msg.style);
        break;
      case 'web:action':
        performWebAction(msg.actionType, msg.actionValue, 'webview');
        break;
    }
  }, []);

  const reload = useCallback(() => {
    setFailed(false);
    setLoading(true);
    webViewRef.current?.reload();
  }, []);

  // Fires only for the main frame
  // (RNCWebViewClient `isForMainFrame`), so a 404'd image never fails the page.
  const onHttpError: NonNullable<WebViewProps['onHttpError']> = ({ nativeEvent }) => {
    if (nativeEvent.statusCode >= 400) setFailed(true);
  };

  return {
    webViewRef,
    startUrl,
    headerTitle,
    backSwipeOwner,
    loading,
    failed,
    onNavigationStateChange,
    handleMessage,
    reload,
    onShouldStartLoadWithRequest: handOffAppLinks,
    onLoadStart: () => setLoading(true),
    onLoadEnd: () => setLoading(false),
    onError: () => {
      setLoading(false);
      setFailed(true);
    },
    onHttpError,
  };
}
