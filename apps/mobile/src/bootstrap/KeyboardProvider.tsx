import { Platform } from 'react-native';
import type { ReactNode } from 'react';
import { KeyboardProvider as KeyboardControllerProvider } from 'react-native-keyboard-controller';

/**
 * QUIRK(react-native-keyboard-controller): enabled on Android it drops `adjustResize` app-wide, which the
 * feedback sheets and search screens rely on, so it mounts on iOS only.
 */
export function KeyboardProvider({ children }: { children: ReactNode }) {
  if (Platform.OS !== 'ios') return children;
  // EVIDENCE: a preload at launch held the main thread 344-799 ms in 3 of 3 cold launches, iOS 26 sim; onboarding and profile setup preload instead.
  return <KeyboardControllerProvider preload={false}>{children}</KeyboardControllerProvider>;
}
