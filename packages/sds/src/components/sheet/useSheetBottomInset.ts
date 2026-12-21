import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Android edge to edge draws a sheet under three-button navigation, ~48dp of opaque bar that takes the taps.
export function useSheetBottomInset(): number {
  const { bottom } = useSafeAreaInsets();
  return Platform.OS === 'android' ? bottom : 0;
}
