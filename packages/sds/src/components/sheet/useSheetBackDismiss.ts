import { useCallback, useEffect, useState, type RefObject } from 'react';
import { BackHandler, Platform } from 'react-native';

interface SheetBackDismissOptions {
  isModal: boolean;
  dismiss: RefObject<{ dismiss?: () => void } | null>;
  onChange?: (index: number) => void;
  onDismiss?: () => void;
}

export function useSheetBackDismiss({ isModal, dismiss, onChange, onDismiss }: SheetBackDismissOptions) {
  const [isUp, setIsUp] = useState(false);
  const handleAnimate = useCallback((_from: number, to: number) => {
    if (to >= 0) setIsUp(true);
  }, []);
  const handleChange = useCallback(
    (index: number) => {
      setIsUp(index >= 0);
      onChange?.(index);
    },
    [onChange],
  );
  const handleDismiss = useCallback(() => {
    setIsUp(false);
    onDismiss?.();
  }, [onDismiss]);

  // Android: gorhom ignores the back button, and back handlers run newest first, so a stacked sheet closes before the one under it
  // and a screen's own handler waits until no sheet is up.
  useEffect(() => {
    if (Platform.OS !== 'android' || !isModal || !isUp) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss.current?.dismiss?.();
      return true;
    });
    return () => sub.remove();
  }, [isModal, isUp, dismiss]);

  return { handleAnimate, handleChange, handleDismiss };
}
