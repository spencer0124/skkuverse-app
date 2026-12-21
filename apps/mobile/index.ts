/**
 * Android quit-state background messages silently fail unless the FCM background message handler
 * is registered at module scope in this entry file, not inside a component.
 * See: https://github.com/invertase/react-native-firebase/discussions/7609
 *
 * The expo-notifications handler must answer within 3 seconds or the notification is dropped.
 */
import { registerBackgroundMessageHandler, setNotificationHandler } from './src/platform/notifications';
import { backgroundMessageHandler } from './src/bootstrap/background-message.service';
import { initCrashlytics } from './src/platform/crashlytics';
import 'expo-router/entry';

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
