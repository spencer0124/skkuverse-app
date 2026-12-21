import { useEffect } from 'react';
import { useRootNavigationState } from 'expo-router';
import { pendingSduiAction } from '@/features/web/web.service';
import { openPushedAction } from '../notifications/notifications.service';

export function PendingSduiActionConsumer() {
  const navState = useRootNavigationState();

  useEffect(() => {
    if (!navState?.key) return;

    const tryConsume = () => {
      const p = pendingSduiAction.consume();
      if (!p) return;
      requestAnimationFrame(() => openPushedAction(p));
    };

    tryConsume();
    return pendingSduiAction.subscribe(tryConsume);
  }, [navState?.key]);

  return null;
}
