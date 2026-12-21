import {
  StyleSheet,
  View,
} from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { WebView } from 'react-native-webview';
import { useT } from '@skkuverse/shared';
import { WEB_BRIDGE_ADVERTISEMENT_JS } from '../web-action.rules';
import { Loader, ResultSection, createThemedStyles } from '@skkuverse/sds';
import { AdaptiveBanner } from '@/features/ads/AdaptiveBanner';
import { AdUnitIds } from '@/platform/ads';
import { useWebBrowser } from './useWebBrowser';

export function WebBrowserScreen({ title, url }: { title?: string; url?: string }) {
  const styles = useStyles();
  const { t } = useT();
  const {
    webViewRef,
    startUrl,
    headerTitle,
    backSwipeOwner,
    loading,
    failed,
    onNavigationStateChange,
    handleMessage,
    reload,
    onShouldStartLoadWithRequest,
    onLoadStart,
    onLoadEnd,
    onError,
    onHttpError,
  } = useWebBrowser({ title, url });

  if (startUrl === null) return <Redirect href="/(tabs)/home" />;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: headerTitle, gestureEnabled: backSwipeOwner === 'screen' }} />

      <View style={styles.content}>
        <WebView
          ref={webViewRef}
          source={{ uri: startUrl }}
          style={styles.webview}
          onMessage={handleMessage}
          injectedJavaScriptBeforeContentLoaded={WEB_BRIDGE_ADVERTISEMENT_JS}
          onNavigationStateChange={onNavigationStateChange}
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
          onLoadStart={onLoadStart}
          onLoadEnd={onLoadEnd}
          onError={onError}
          onHttpError={onHttpError}
          javaScriptEnabled
          domStorageEnabled
          allowsBackForwardNavigationGestures={backSwipeOwner === 'page'}
        />

        {loading && !failed ? (
          <View style={styles.overlay} pointerEvents="none">
            <Loader size="medium" tone="neutral" delay={700} />
          </View>
        ) : null}

        {failed ? (
          <View style={styles.overlay}>
            <ResultSection
              title={t('error.somethingWrong')}
              description={t('error.checkNetwork')}
              primaryActionProps={{ children: t('common.retry'), onPress: reload }}
            />
          </View>
        ) : null}
      </View>

      <AdaptiveBanner unitId={AdUnitIds.webviewBanner} />
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  container: {
    flex: 1,
    backgroundColor: color.bg.layerDefault,
  },
  content: {
    flex: 1,
    position: 'relative',
  },
  webview: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.bg.layerFloating,
  },
}));

