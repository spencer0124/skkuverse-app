import { Platform } from 'react-native';
import type { ReactNode } from 'react';
import { KeyboardProvider as KeyboardControllerProvider } from 'react-native-keyboard-controller';

/**
 * react-native-keyboard-controller, enabled on Android, drops `adjustResize` app-wide, so it mounts
 * on iOS only.
 */
export function KeyboardProvider({ children }: { children: ReactNode }) {
  if (Platform.OS !== 'ios') return children;
  return <KeyboardControllerProvider preload={false}>{children}</KeyboardControllerProvider>;
}
