/**
 * Custom entry point — registers the FCM background message handler
 * BEFORE expo-router/entry calls AppRegistry.registerComponent.
 *
 * Without this, Android quit-state background messages silently fail
 * because the handler isn't registered early enough.
 * See: https://github.com/invertase/react-native-firebase/discussions/7609
 *
 * The expo-notifications handler must answer within 3 seconds or the notification is dropped.
 */
import { registerBackgroundMessageHandler, setNotificationHandler } from './src/platform/notifications';
import { backgroundMessageHandler } from './src/bootstrap/background-message.service';
import { initCrashlytics } from './src/platform/crashlytics';

initCrashlytics();
registerBackgroundMessageHandler(backgroundMessageHandler);
setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// eslint-disable-next-line import/first -- the handlers above register before the router entry loads
import 'expo-router/entry';
