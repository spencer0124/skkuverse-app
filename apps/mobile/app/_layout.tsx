import { useEffect } from 'react';
import '@/platform/ota-init';
import '@/platform/splash-init';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-reanimated';

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { SchemeStatusBar } from '@/components/SchemeStatusBar';
import { ErrorBoundary } from '@/bootstrap/ErrorBoundary';
import { KeyboardProvider } from '@/bootstrap/KeyboardProvider';
import { QueryProvider } from '@/bootstrap/QueryProvider';
import { InitGate } from '@/bootstrap/InitGate';
import { SDSProvider, useSemanticColors } from '@skkuverse/sds';
import { useT } from '@skkuverse/shared';
import { useNotificationHandler } from '@/bootstrap/notifications/useNotificationHandler';
import { useDefaultHeaderOptions } from '@/components/useDefaultHeaderOptions';
import { SHELL } from '@/bootstrap/shell.service';
import { openMapAtPlace } from '@/features/map/map.service';
import { openPlaceAsScreen } from '@/features/transit/transit.service';
import { registerMapPlaceOpener } from '@/features/web/web.service';
import { PendingNoticeLinkConsumer } from '@/bootstrap/deep-links/PendingNoticeLinkConsumer';
import { PendingProfileSetupConsumer } from '@/bootstrap/deep-links/PendingProfileSetupConsumer';
import { PendingMiniAppLinkConsumer } from '@/bootstrap/deep-links/PendingMiniAppLinkConsumer';
import { PendingSduiActionConsumer } from '@/bootstrap/deep-links/PendingSduiActionConsumer';
import { UnopenableGameToast } from '@/features/web/UnopenableGameToast';
import { SharedNoticeLinkToast } from '@/features/notices/share-link/SharedNoticeLinkToast';

registerMapPlaceOpener(SHELL === 'shared-map' ? openMapAtPlace : openPlaceAsScreen);

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function RootLayout() {
  const color = useSemanticColors();
  const headerOptions = useDefaultHeaderOptions();
  useNotificationHandler();

  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  }, []);

  const { t } = useT();

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
        <KeyboardProvider>
        <SDSProvider>
          <SchemeStatusBar />
          <QueryProvider>
            <InitGate>
              <BottomSheetModalProvider>
              <Stack screenOptions={headerOptions}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Skkuverse' }} />
                <Stack.Screen
                  name="index"
                  options={{ headerShown: false, title: t('nav.home') }}
                />
                <Stack.Screen
                  name="search"
                  options={{
                    headerShown: false,
                    animation: 'none',
                  }}
                />

                <Stack.Screen
                  name="settings/index"
                  options={{ title: t('settings.title') }}
                />
                <Stack.Screen
                  name="notifications/settings"
                  options={{ title: t('notifications.settings') }}
                />
                <Stack.Screen
                  name="notifications/essential"
                  options={{ title: t('notifications.essential') }}
                />
                <Stack.Screen
                  name="notifications/services"
                  options={{ title: t('notifications.services') }}
                />
                <Stack.Screen
                  name="notifications/notices"
                  options={{ title: t('notifications.notices') }}
                />
                <Stack.Screen
                  name="notices/saved"
                  options={{ title: t('notices.saved') }}
                />
                <Stack.Screen
                  name="miniapp-feed/[id]"
                  options={{ title: t('miniappFeed.title') }}
                />
                <Stack.Screen
                  name="settings/debug-logs"
                  options={{ title: '디버깅 로그' }}
                />
                <Stack.Screen
                  name="map/hssc"
                  options={{ title: '인사캠 건물지도' }}
                />
                <Stack.Screen
                  name="map/hssc-credit"
                  options={{ title: '인사캠 건물지도' }}
                />
                <Stack.Screen
                  name="map/building/[skkuId]/calendar"
                  options={{ title: t('building.calendar') }}
                />
                <Stack.Screen name="webview" />
                <Stack.Screen name="mini-app" />

                <Stack.Screen
                  name="onboarding"
                  options={{
                    headerShown: false,
                    presentation: 'fullScreenModal',
                    gestureEnabled: false,
                  }}
                />
                <Stack.Screen
                  name="login"
                  options={{
                    headerShown: false,
                    presentation: 'modal',
                  }}
                />
                <Stack.Screen
                  name="games/[id]/index"
                  options={{
                    headerShown: false,
                    presentation: 'fullScreenModal',
                    gestureEnabled: false,
                  }}
                />
                <Stack.Screen
                  name="games/[id]/leaderboard"
                  options={{
                    headerShown: false,
                    presentation: 'transparentModal',
                    animation: 'fade',
                    contentStyle: { backgroundColor: 'transparent' },
                  }}
                />
                <Stack.Screen
                  name="profile-setup"
                  options={{
                    headerShown: false,
                    presentation: 'fullScreenModal',
                    gestureEnabled: false,
                  }}
                />
                <Stack.Screen
                  name="sds-states"
                  options={{
                    title: 'SDS States',
                    presentation: 'modal',
                  }}
                />
                <Stack.Screen
                  name="auth-faults"
                  options={{
                    title: 'Auth faults',
                    presentation: 'modal',
                  }}
                />
                <Stack.Screen name="video-gallery" options={{ headerShown: false }} />
                <Stack.Screen
                  name="video-player"
                  options={{
                    headerShown: false,
                    presentation: 'fullScreenModal',
                    gestureEnabled: false,
                  }}
                />
                <Stack.Screen
                  name="notices/picker"
                  options={{
                    headerShown: false,
                    presentation: 'fullScreenModal',
                    contentStyle: { backgroundColor: color.bg.layerDefault },
                  }}
                />
              </Stack>
              <PendingNoticeLinkConsumer />
              <PendingProfileSetupConsumer />
              <PendingMiniAppLinkConsumer />
              <PendingSduiActionConsumer />
              <UnopenableGameToast />
              <SharedNoticeLinkToast />
              </BottomSheetModalProvider>
            </InitGate>
          </QueryProvider>
        </SDSProvider>
        </KeyboardProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
